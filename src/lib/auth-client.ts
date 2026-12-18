import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields, jwtClient } from "better-auth/client/plugins";

export const authClient = createAuthClient({
    baseURL: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    plugins: [
        jwtClient(),
        inferAdditionalFields({
            user: {
                role: { type: "string", required: false },
                sellerStatus: { type: "string", required: false },
                isBanned: { type: "boolean", required: false },
                phone: { type: "string", required: false },
                address: { type: "string", required: false },
                businessName: { type: "string", required: false },
                businessDescription: { type: "string", required: false },
                wantToSell: { type: "boolean", required: false },
            },
        }),
    ],
});

export type AuthSession = typeof authClient.$Infer.Session;
