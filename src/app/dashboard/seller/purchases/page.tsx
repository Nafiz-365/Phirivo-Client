import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardTitle,
} from "@/components/ui/card";

export default function SellerPurchasesPage() {
    return (
        <main className="space-y-6 p-4 sm:p-6 lg:p-8">
            <div>
                <p className="text-sm text-muted-foreground">Seller buyer activity</p>
                <h1 className="font-display text-3xl font-bold">My Purchases</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                    Your purchases use the same order and payment tools as buyer accounts.
                </p>
            </div>
            <Card className="max-w-2xl rounded-xl">
                <CardContent className="flex flex-col items-start p-6">
                    <ShoppingBag
                        aria-hidden="true"
                        className="size-6 text-muted-foreground"
                    />
                    <CardTitle className="mt-4 font-display text-xl">
                        Buyer activity
                    </CardTitle>
                    <CardDescription className="mt-2 max-w-lg">
                        View orders, payment status, delivery progress, and
                        reviews from your buyer workspace.
                    </CardDescription>
                    <Button
                        nativeButton={false}
                        render={<Link href="/dashboard/user/orders" />}
                        className="mt-5"
                    >
                        View purchases
                    </Button>
                </CardContent>
            </Card>
        </main>
    );
}
