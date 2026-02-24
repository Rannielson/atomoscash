"use client";

import { main_font } from "@/public/fonts/font_index";
import MagnetLines from "../magnet-lines";

function AuthSidebar() {
	return (
		<div className={`${main_font.className} relative hidden min-w-[320px] flex-col overflow-hidden bg-welcome-banner text-welcome-banner-foreground md:flex md:min-w-[380px]`}>
			<div className="absolute inset-0 flex items-center justify-center opacity-[0.18] pointer-events-none">
				<MagnetLines
					rows={12}
					columns={20}
					containerSize="110%"
					lineColor="currentColor"
					lineWidth="0.3vmin"
					lineHeight="4.5vmin"
					baseAngle={-3}
					className="text-welcome-banner-foreground"
				/>
			</div>

			<div className="relative flex flex-1 flex-col justify-center p-10 md:p-12">
				<div className="space-y-6">
					<h2 className="text-2xl font-semibold leading-tight tracking-tight md:text-3xl">
						Suas finanças,
						<br />
						<span className="opacity-95">do seu jeito</span>
					</h2>
					<p className="text-sm leading-relaxed opacity-90 md:text-base">
						Centralize despesas, organize cartões e acompanhe metas mensais em
						um painel inteligente feito para o seu dia a dia.
					</p>
					<ul className="space-y-2 text-sm opacity-90">
						<li className="flex items-center gap-2">
							<span className="h-1.5 w-1.5 rounded-full bg-current" />
							Dashboard com métricas em tempo real
						</li>
						<li className="flex items-center gap-2">
							<span className="h-1.5 w-1.5 rounded-full bg-current" />
							Relatórios e gráficos detalhados
						</li>
						<li className="flex items-center gap-2">
							<span className="h-1.5 w-1.5 rounded-full bg-current" />
							Gestão de cartões e parcelamentos
						</li>
					</ul>
				</div>
			</div>
		</div>
	);
}

export default AuthSidebar;
