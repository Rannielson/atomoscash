import Image from "next/image";
import { cn } from "@/lib/utils/ui";
import { version } from "@/package.json";

interface LogoProps {
	variant?: "full" | "small";
	className?: string;
	showVersion?: boolean;
}

export function Logo({
	variant = "full",
	className,
	showVersion = false,
}: LogoProps) {
	if (variant === "small") {
		return (
			<Image
				src="/logo_small.png"
				alt="ÁtomosCash"
				width={32}
				height={32}
				className={cn("object-contain", className)}
				priority
			/>
		);
	}

	return (
		<div className={cn("flex items-center gap-1.5 py-4", className)}>
			<Image
				src="/logo_small.png"
				alt="ÁtomosCash"
				width={28}
				height={28}
				className="object-contain"
				priority
			/>
			<span className="text-base font-bold tracking-tight text-foreground">
				ÁtomosCash
			</span>
			{showVersion && (
				<span className="text-[10px] font-medium text-muted-foreground">
					v{version}
				</span>
			)}
		</div>
	);
}
