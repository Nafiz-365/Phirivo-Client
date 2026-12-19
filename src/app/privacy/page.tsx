export default function PrivacyPage() {
    return (
        <main className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
            <h1 className="font-display text-4xl font-bold">Privacy Policy</h1>
            <p className="mt-6 leading-7 text-muted-foreground">
                Phirivo uses account, listing, order, payment, and review data
                to operate the marketplace securely. Payment details are handled
                by Stripe and are not stored directly in listing or order records.
            </p>
        </main>
    );
}
