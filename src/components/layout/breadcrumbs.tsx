"use client";
import Link from "next/link";
import { useProfileSimulation } from "@/modules/profile-simulation/selector";
import { usePathname } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { routeLabel } from "@/modules/navigation/catalog";
export function Breadcrumbs({ contract }: { contract?: string } = {}) {
  const raw = usePathname(),
    simulation = useProfileSimulation();
  const pathname = simulation
    ? raw.replace(/^\/simulacao(?=\/|$)/, "") || "/home"
    : raw;
  const prefix = simulation ? "/simulacao" : "";
  const personPage = pathname.startsWith("/gente-gestao/pessoas/");
  return (
    <nav
      aria-label="Localização"
      className="min-w-0 text-xs text-muted-foreground"
    >
      <ol className="flex flex-wrap items-center gap-1.5">
        <li>
          <Link href={prefix + "/home"} className="hover:text-primary">
            YouCon People
          </Link>
        </li>
        <li aria-hidden="true">
          <ChevronRight size={12} />
        </li>
        {personPage && (
          <>
            <li>
              <Link
                href={prefix + "/gente-gestao"}
                className="hover:text-primary"
              >
                Colaboradores
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight size={12} />
            </li>
          </>
        )}
        <li aria-current="page" className="font-medium text-foreground">
          {contract === "PJ" && pathname === "/avaliacao-de-desempenho"
            ? "Qualidade das Entregas"
            : routeLabel(pathname)}
        </li>
      </ol>
    </nav>
  );
}
