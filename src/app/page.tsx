import { PhirivoMark } from "@/components/common/PhirivoMark";

export default function Home() {
    return (
        <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-[#FAFAF8] px-4">
            <div className="flex items-center gap-3">
                <PhirivoMark className="size-14" />
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-[#0F3D2E]">
                        Phirivo
                    </h1>
                    <p className="text-sm text-neutral-500">
                        Give it a second life.
                    </p>
                </div>
            </div>
            <p className="max-w-md text-center text-neutral-600">
                Foundation is up. Next steps will build the real home page,
                browse, dashboards, and the full marketplace.
            </p>
        </main>
    );
}
