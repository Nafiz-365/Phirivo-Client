import Link from "next/link";

export default function SellerPurchasesPage() {
    return (
        <main className="p-6">
            <h1 className="font-display text-3xl font-bold">My Purchases</h1>
            <p className="mt-2 text-sm text-muted-foreground">
                Seller buyer activity uses the standard order view.
            </p>
            <Link
                href="/dashboard/user/orders"
                className="mt-5 inline-flex h-9 items-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground"
            >
                View Purchases
            </Link>
        </main>
    );
}
