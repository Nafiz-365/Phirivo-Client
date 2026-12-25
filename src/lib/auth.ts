import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";
import { createAuthMiddleware, APIError } from "better-auth/api";
import { MongoClient, ObjectId } from "mongodb";

const uri = process.env.MONGODB_URI;
if (!uri) {
    throw new Error("MONGODB_URI must be set in .env.local");
}

const authSecret = process.env.BETTER_AUTH_SECRET;
if (!authSecret) {
    throw new Error("BETTER_AUTH_SECRET must be set in .env.local");
}

// Reuse MongoClient across hot reloads in dev
declare global {
    var _phirivoMongoClient: MongoClient | undefined;
}

let mongoClient: MongoClient;
if (process.env.NODE_ENV === "development") {
    if (!global._phirivoMongoClient) {
        global._phirivoMongoClient = new MongoClient(uri);
    }
    mongoClient = global._phirivoMongoClient;
} else {
    mongoClient = new MongoClient(uri);
}

const dbName = process.env.MONGODB_DB_NAME || "phirivo";
const database = mongoClient.db(dbName);

// Export collections for use by hooks.after
const usersCollection = database.collection("user");
const sellerApplicationsCollection = database.collection("sellerApplications");

export const auth = betterAuth({
    database: mongodbAdapter(database, { client: mongoClient }),
    secret: authSecret,
    baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",

    emailAndPassword: {
        enabled: true,
        minPasswordLength: 6,
    },

    socialProviders:
        process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
            ? {
                  google: {
                      clientId: process.env.GOOGLE_CLIENT_ID,
                      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
                  },
              }
            : undefined,

    plugins: [
        jwt({
            // The BFF route attaches the JWT manually to Express calls
            disableSettingJwtHeader: true,
        }),
    ],

    session: {
        // CRITICAL: disable cookie cache so role/sellerStatus changes from
        // the database are visible immediately. Without this, a newly-
        // approved seller would stay on the pending page for up to 7 days.
        cookieCache: {
            enabled: false,
        },
    },

    databaseHooks: {
        session: {
            create: {
                // Block banned accounts for every sign-in method, including
                // Google OAuth which bypasses the email sign-in hook.
                before: async (session) => {
                    const userId = String(session.userId || "");
                    if (!ObjectId.isValid(userId)) return;
                    const user = await usersCollection.findOne({
                        _id: new ObjectId(userId),
                    });
                    if (user?.isBanned === true) {
                        throw new APIError("FORBIDDEN", {
                            message:
                                "Your account has been banned. Contact support.",
                        });
                    }
                },
            },
        },
    },

    user: {
        additionalFields: {
            role: {
                type: "string",
                defaultValue: "user",
                required: false,
                input: false,
            },
            sellerStatus: {
                type: "string",
                defaultValue: "",
                required: false,
                input: false,
            },
            wantToSell: {
                type: "boolean",
                defaultValue: false,
                required: false,
                input: true, // client can send at signup
            },
            isBanned: {
                type: "boolean",
                defaultValue: false,
                required: false,
                input: false,
            },
            phone: {
                type: "string",
                defaultValue: "",
                required: false,
                input: true,
            },
            address: {
                type: "string",
                defaultValue: "",
                required: false,
                input: true,
            },
            businessName: {
                type: "string",
                defaultValue: "",
                required: false,
                input: true,
            },
            businessDescription: {
                type: "string",
                defaultValue: "",
                required: false,
                input: true,
            },
        },
    },

    hooks: {
        before: createAuthMiddleware(async (ctx) => {
            // Enforce password rules server-side (client validates too)
            if (ctx.path === "/sign-up/email") {
                const password = ctx.body?.password as string | undefined;
                if (
                    !password ||
                    password.length < 6 ||
                    !/[A-Z]/.test(password) ||
                    !/[a-z]/.test(password)
                ) {
                    throw new APIError("BAD_REQUEST", {
                        message:
                            "Password must be at least 6 characters and include one uppercase and one lowercase letter.",
                    });
                }

                if (ctx.body?.wantToSell === true) {
                    const businessName = (
                        ctx.body?.businessName as string | undefined
                    )?.trim();
                    const businessDescription = (
                        ctx.body?.businessDescription as string | undefined
                    )?.trim();
                    if (!businessName || !businessDescription) {
                        throw new APIError("BAD_REQUEST", {
                            message:
                                "Business name and description are required for seller registration.",
                        });
                    }
                }
            }

            // Reject banned users at sign-in
            if (ctx.path === "/sign-in/email") {
                const email = (
                    ctx.body?.email as string | undefined
                )?.toLowerCase();
                if (email) {
                    const user = await usersCollection.findOne({ email });
                    if (user?.isBanned === true) {
                        throw new APIError("FORBIDDEN", {
                            message:
                                "Your account has been banned. Contact support.",
                        });
                    }
                }
            }
        }),

        after: createAuthMiddleware(async (ctx) => {
            // When a new user signs up and selected "I want to Sell",
            // promote them to pending seller + create the application record.
            if (
                ctx.path === "/sign-up/email" &&
                ctx.body?.wantToSell === true
            ) {
                const email = (
                    ctx.body?.email as string | undefined
                )?.toLowerCase();
                if (!email) return;

                const user = await usersCollection.findOne({ email });
                if (!user) {
                    console.warn(
                        "Seller promotion: user not found after signup",
                        email,
                    );
                    return;
                }

                const now = new Date();

                await usersCollection.updateOne(
                    { _id: user._id },
                    {
                        $set: {
                            role: "seller",
                            sellerStatus: "pending",
                            updatedAt: now,
                        },
                    },
                );

                // Idempotent — only insert if no application exists yet
                const existing = await sellerApplicationsCollection.findOne({
                    userId: user._id.toString(),
                });
                if (!existing) {
                    await sellerApplicationsCollection.insertOne({
                        userId: user._id.toString(),
                        businessName:
                            (ctx.body?.businessName as string) ||
                            user.name ||
                            "",
                        businessDescription:
                            (ctx.body?.businessDescription as string) || "",
                        nidOrDocument: "",
                        status: "pending",
                        reviewedBy: null,
                        reviewedAt: null,
                        createdAt: now,
                    });
                }
            }
        }),
    },
});

export type Session = typeof auth.$Infer.Session;
