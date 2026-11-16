import { Link } from "react-router-dom";
import { MoreVertical, Phone } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const Header = () => (
  <header className="sticky top-0 z-20 border-b border-border/70 bg-background/85 backdrop-blur">
    <div className="mx-auto flex w-full max-w-[860px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
      <Link to="/" className="font-display text-[24px] italic text-foreground no-underline echo-fade">
        <span className="mr-1">●</span>Cor ad Cor
      </Link>
      <nav className="hidden items-center gap-5 md:flex">
        <Link to="/recursos" className="font-body text-[11px] uppercase tracking-[0.24em] text-muted-foreground hover:text-foreground no-underline echo-fade">← Recursos</Link>
        <Link to="/why" className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade">Why</Link>
        <Link to="/about" className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade">About</Link>
        <Link to="/thanks" className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade">Thanks</Link>
        <Link to="/login" className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade">Login</Link>
      </nav>
      <div className="flex items-center gap-3 md:hidden">
        <Link to="/recursos" className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade">← Recursos</Link>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="rounded-full border border-border/70 p-2 echo-fade" aria-label="More options">
              <MoreVertical size={16} strokeWidth={1.5} className="text-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="echo-paper min-w-[180px] rounded-[16px] border border-border/70 p-1">
            <DropdownMenuItem asChild className="rounded-[10px] font-body text-[12px] cursor-pointer"><Link to="/recursos">Recursos</Link></DropdownMenuItem>
            <DropdownMenuItem asChild className="rounded-[10px] font-body text-[12px] cursor-pointer"><Link to="/why">Why we exist</Link></DropdownMenuItem>
            <DropdownMenuItem asChild className="rounded-[10px] font-body text-[12px] cursor-pointer"><Link to="/about">About Cor ad Cor</Link></DropdownMenuItem>
            <DropdownMenuItem asChild className="rounded-[10px] font-body text-[12px] cursor-pointer"><Link to="/thanks">Thank you wall</Link></DropdownMenuItem>
            <DropdownMenuItem asChild className="rounded-[10px] font-body text-[12px] cursor-pointer"><Link to="/login">Login</Link></DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  </header>
);

const CrisisBanner = () => (
  <aside
    role="note"
    className="rounded-[var(--radius)] border border-destructive/40 bg-destructive/5 px-5 py-4 sm:px-6 sm:py-5"
  >
    <div className="flex items-start gap-3">
      <Phone size={16} strokeWidth={1.6} className="mt-1 shrink-0 text-destructive" />
      <div className="flex-1">
        <p className="font-body text-[11px] uppercase tracking-[0.22em] text-destructive">
          Si vos o alguien que conocés está en riesgo
        </p>
        <p className="mt-2 font-body text-[13px] leading-6 text-foreground">
          <strong>Línea Vida — Prevención del suicidio (24 hs, gratuita):</strong>{" "}
          <a href="tel:08000767" className="underline underline-offset-4">0800 0767</a>{" "}·{" "}
          <a href="tel:*0767" className="underline underline-offset-4">*0767</a> desde celular.
        </p>
        <p className="mt-1 font-body text-[12px] leading-6 text-muted-foreground">
          Línea de apoyo emocional (MSP): <a href="tel:08001920" className="underline underline-offset-4">0800 1920</a>{" "}·{" "}
          Emergencias: <a href="tel:911" className="underline underline-offset-4">911</a> / <a href="tel:105" className="underline underline-offset-4">105</a>.
        </p>
      </div>
    </div>
  </aside>
);

const Section = ({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: React.ReactNode;
}) => (
  <section className="border-t border-border/60 pt-10">
    <p className="font-body text-[11px] uppercase tracking-[0.24em] text-muted-foreground">
      {eyebrow}
    </p>
    <h2 className="mt-3 font-display text-[30px] italic leading-[1.15] text-foreground sm:text-[36px]">
      {title}
    </h2>
    <div className="mt-5 flex flex-col gap-4 font-body text-[14px] leading-7 text-foreground/90">
      {children}
    </div>
  </section>
);

const TwoCol = ({
  left,
  right,
}: {
  left: { title: string; items: string[] };
  right: { title: string; items: string[] };
}) => (
  <div className="mt-2 grid gap-4 md:grid-cols-2">
    {[left, right].map((col) => (
      <div
        key={col.title}
        className="echo-paper rounded-[var(--radius)] border border-border/70 px-5 py-5"
      >
        <p className="font-display text-[18px] italic text-foreground">{col.title}</p>
        <ul className="mt-3 flex flex-col gap-2">
          {col.items.map((it) => (
            <li key={it} className="font-body text-[13px] leading-6 text-muted-foreground">
              — {it}
            </li>
          ))}
        </ul>
      </div>
    ))}
  </div>
);

const StatsTable = () => (
  <div className="echo-paper overflow-hidden rounded-[var(--radius)] border border-border/70">
    <table className="w-full text-left">
      <thead>
        <tr className="border-b border-border/70 bg-muted/30">
          <th className="px-4 py-3 font-body text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Año</th>
          <th className="px-4 py-3 font-body text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Muertes</th>
          <th className="px-4 py-3 font-body text-[11px] uppercase tracking-[0.2em] text-muted-foreground">Tasa / 100.000</th>
        </tr>
      </thead>
      <tbody className="font-body text-[13px]">
        {[
          ["2015", "643", "18,55"],
          ["2020", "718", "20,30"],
          ["2022 (pico)", "823", "23,20"],
          ["2023", "763", "21,40"],
          ["2024", "764", "21,35"],
          ["2025", "668", "19,16"],
        ].map(([y, n, t]) => (
          <tr key={y} className="border-b border-border/50 last:border-0">
            <td className="px-4 py-3 text-foreground">{y}</td>
            <td className="px-4 py-3 text-foreground">{n}</td>
            <td className="px-4 py-3 text-foreground">{t}</td>
          </tr>
        ))}
      </tbody>
    </table>
    <p className="border-t border-border/60 bg-muted/20 px-4 py-2 font-body text-[11px] italic text-muted-foreground">
      Fuente: MSP, Departamento de Estadísticas Vitales. Cifras presentadas el 17/07/2026.
    </p>
  </div>
);

const HelpLines = () => (
  <div className="echo-paper rounded-[var(--radius)] border border-border/70 px-5 py-5">
    <p className="font-display text-[18px] italic text-foreground">
      Líneas de ayuda en Uruguay · 24/7
    </p>
    <ul className="mt-4 flex flex-col divide-y divide-border/60">
      {[
        { name: "Línea Vida — Prevención del suicidio", value: "0800 0767 · *0767 (celular)" },
        { name: "Línea de apoyo emocional (MSP)", value: "0800 1920" },
        { name: "Emergencias", value: "911 / 105" },
        { name: "Contás Conmigo (IMM, jóvenes)", value: "WhatsApp 099 019 500" },
        { name: "Cor ad Cor — apoyo entre pares", value: "coradcor.org" },
      ].map((r) => (
        <li key={r.name} className="flex items-center justify-between gap-3 py-2.5">
          <span className="font-body text-[13px] text-foreground">{r.name}</span>
          <span className="font-body text-[12px] text-muted-foreground">{r.value}</span>
        </li>
      ))}
    </ul>
    <p className="mt-4 font-body text-[11px] italic leading-5 text-muted-foreground">
      Las líneas 0800 son gratuitas y confidenciales, atendidas por operadores capacitados.
    </p>
  </div>
);

const Report2026 = () => {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <main className="mx-auto w-full max-w-[860px] px-4 pb-20 pt-10 sm:px-6">
        {/* Hero */}
        <p className="font-body text-[11px] uppercase tracking-[0.28em] text-muted-foreground">
          17 de julio · Día Nacional de Prevención del Suicidio
        </p>
        <h1 className="mt-4 font-display text-[42px] italic leading-[1.05] text-foreground sm:text-[56px]">
          Un panorama para entender, y para actuar.
        </h1>
        <p className="mt-5 max-w-[640px] font-body text-[14px] leading-7 text-muted-foreground">
          Informe elaborado por Cor ad Cor a partir de los datos oficiales del
          Ministerio de Salud Pública (Uruguay, 2026), la Ley N.º 18.097, y las
          guías de la Organización Panamericana de la Salud. No sustituye una
          evaluación clínica: es una lectura para entender qué está pasando y
          qué se puede hacer.
        </p>

        <div className="mt-8">
          <CrisisBanner />
        </div>

        {/* 1 */}
        <Section eyebrow="Uno" title="Qué se conmemora hoy">
          <p>
            Uruguay conmemora cada 17 de julio el <em>Día Nacional para la
            Prevención del Suicidio</em>, establecido por la Ley N.º 18.097 del
            12 de enero de 2007. La norma no fija solo una fecha simbólica: su
            artículo 2 obliga a las instituciones educativas y a los organismos
            públicos vinculados al tema a desarrollar actividades de
            información calificada y veraz. El artículo 3 exige, además, la
            capacitación obligatoria del personal de salud, bomberos y policía
            en la atención de personas con señales de comportamiento suicida.
          </p>
          <p>
            La coordinación recae en la <strong>Comisión Nacional Honoraria
            de Prevención del Suicidio</strong>, creada por Decreto N.º 378/004,
            integrada por el MSP —que la preside—, el Ministerio del Interior,
            el MEC y el MIDES.
          </p>
        </Section>

        {/* 2 */}
        <Section eyebrow="Dos" title="Uruguay en el panorama regional">
          <p>
            Uruguay aparece con frecuencia entre los países más seguros y con
            mejor calidad de vida de América Latina. Y sin embargo, sus tasas
            de suicidio <strong>triplican el promedio mundial y regional</strong>:
            mientras el continente oscila en torno a 9-10 casos cada 100.000
            habitantes, Uruguay sigue anclado por encima de 19.
          </p>
          <p>
            Los especialistas describen esta paradoja —bienestar material
            combinado con tasas elevadas de suicidio— como un fenómeno
            multicausal, en el que inciden factores estructurales, sociales,
            biológicos y personales al mismo tiempo. Ninguna intervención
            aislada alcanza: se requiere un abordaje integral.
          </p>
        </Section>

        {/* 3 */}
        <Section eyebrow="Tres" title="Las cifras oficiales 2025">
          <p>
            En 2025 se registraron <strong>668 muertes por suicidio</strong> en
            Uruguay, equivalentes a una tasa de <strong>19,16 cada 100.000
            habitantes</strong>: la más baja desde 2015. Es una caída
            pronunciada respecto de 2024 (764 muertes, tasa 21,35) y del pico
            de la última década, registrado en 2022 (823 muertes).
          </p>
          <StatsTable />
          <p className="mt-2">
            La contracara es la <strong>morbilidad por autolesiones</strong>: en
            2025 se registraron <strong>6.140 intentos de autoeliminación (IAE)</strong>,
            protagonizados por 5.144 personas. Es decir: mientras bajan los
            suicidios consumados, la cantidad de personas atravesando crisis
            severas sigue creciendo. El descenso en la mortalidad no es una
            señal de que el sufrimiento haya disminuido — es una señal de que
            algunas intervenciones están conteniendo el eslabón final de la
            cadena. El trabajo, río arriba, sigue pendiente.
          </p>
        </Section>

        {/* 4 */}
        <Section eyebrow="Cuatro" title="Diferencias por sexo y edad">
          <p>
            En 2025, el <strong>79% de las muertes</strong> por suicidio
            correspondieron a hombres y el <strong>21% a mujeres</strong>: una
            brecha estructural que se mantiene desde el año 2000, con una tasa
            masculina que casi cuadruplica a la femenina (31,2 vs 7,9).
          </p>
          <p>
            El patrón se invierte en los intentos: son las mujeres quienes los
            protagonizan con mayor frecuencia. En 2024, la tasa de IAE en
            mujeres (223,3 c/100.000) más que duplicó a la de los hombres (96,5).
          </p>
          <p>
            Las mayores tasas de mortalidad se concentran en los extremos
            etarios: <strong>personas de 80 años o más</strong> y el grupo de
            <strong> 30 a 34 años</strong>. Los intentos, en cambio, se
            concentran en la adolescencia: la franja de <strong>15 a 19 años</strong>{" "}
            encabeza los IAE, seguida por 20-24. En 2021, el suicidio fue la
            primera causa de muerte entre adolescentes de 15 a 19 años.
          </p>
        </Section>

        {/* 5 */}
        <Section eyebrow="Cinco" title="Factores de riesgo y factores protectores">
          <TwoCol
            left={{
              title: "Factores de riesgo",
              items: [
                "Intentos previos de autoeliminación.",
                "Trastornos de salud mental no tratados (depresión, ansiedad).",
                "Consumo problemático de alcohol u otras sustancias.",
                "Aislamiento social y falta de redes de apoyo.",
                "Bullying y ciberacoso.",
                "Violencia, abuso, o crisis vitales recientes (pérdidas, rupturas, dificultades económicas).",
                "Dificultades de acceso oportuno a la atención en salud mental.",
                "Pertenecer a poblaciones con mayor exposición a la discriminación.",
              ],
            }}
            right={{
              title: "Factores protectores",
              items: [
                "Redes de apoyo familiar y de pares sólidas.",
                "Espacios de escucha sin juicio, donde hablar no esté estigmatizado.",
                "Acceso oportuno a atención profesional.",
                "Sentido de pertenencia y un proyecto de vida percibido como posible.",
                "Habilidades y confianza para pedir ayuda.",
                "Entornos educativos y comunitarios que abordan el tema de forma abierta.",
              ],
            }}
          />
        </Section>

        {/* 6 */}
        <Section eyebrow="Seis" title="Señales de alerta">
          <p>
            Estas señales expresan sufrimiento emocional y desesperanza.
            Ninguna debe minimizarse, y su presencia no siempre es evidente
            para quienes rodean a la persona.
          </p>
          <ul className="flex flex-col gap-2 pl-2 font-body text-[13px] leading-6 text-muted-foreground">
            <li>— Hablar, directa o indirectamente, de querer morir, de sentirse una carga, o de no encontrarle sentido a seguir.</li>
            <li>— Cambios bruscos de ánimo, aislamiento repentino, o una calma inusual después de un período de angustia sostenida.</li>
            <li>— Despedirse de forma inusual, regalar pertenencias importantes, o dar por cerrados temas pendientes.</li>
            <li>— Aumento notorio en el consumo de alcohol u otras sustancias.</li>
            <li>— Señales de autolesión.</li>
          </ul>
          <p className="rounded-[var(--radius)] border border-border/60 bg-muted/20 px-4 py-3 font-body text-[13px] leading-6 text-foreground">
            <strong>Preguntar directamente si alguien está pensando en el
            suicidio no aumenta el riesgo.</strong> La evidencia disponible
            muestra lo contrario: suele ser un alivio para la persona, y abre
            una puerta real para pedir ayuda.
          </p>
        </Section>

        {/* 7 */}
        <Section eyebrow="Siete" title="Qué hacer si vos, o alguien que conocés, está en riesgo">
          <ul className="flex flex-col gap-2 pl-2 font-body text-[13px] leading-6 text-muted-foreground">
            <li>— Preguntar directamente y escuchar sin juzgar, sin minimizar y sin apurar la conversación.</li>
            <li>— No dejar sola a la persona durante una crisis aguda.</li>
            <li>— Ayudar a limitar, cuando sea posible, el acceso a medios que puedan usarse para hacerse daño.</li>
            <li>— Acompañar a contactar una línea de ayuda o un servicio de salud, en vez de dejar que la persona lo haga sola.</li>
            <li>— Hacer seguimiento después de la crisis: el riesgo no siempre termina en un único momento.</li>
          </ul>
        </Section>

        {/* 8 */}
        <Section eyebrow="Ocho" title="El rol del apoyo entre pares">
          <p>
            <em>Cor ad cor loquitur</em> — el corazón habla al corazón. Es el
            lema que da nombre a esta plataforma, y también describe qué es lo
            que hacemos: comunicación auténtica y acompañamiento empático entre
            personas comunes, no clínicas.
          </p>
          <p>
            El apoyo entre pares es, en sí mismo, un{" "}
            <strong>factor protector reconocido</strong>: reduce el aislamiento,
            ofrece un espacio de escucha sin juicio, y facilita que alguien en
            riesgo se anime a hablar antes de que la situación se agrave. No
            reemplaza la atención profesional, pero suele ser el primer paso —y
            a veces el único accesible en el momento— antes de llegar a ella.
          </p>
          <p>
            Acompañar a alguien también tiene límites. Quien ofrece apoyo entre
            pares no está ahí para diagnosticar ni para sostener solo una
            crisis aguda: está ahí para escuchar, acompañar, y ayudar a
            conectar a la persona con ayuda profesional o con una línea
            especializada. Cuidar la propia salud emocional como acompañante
            —y saber cuándo derivar— es parte de hacer bien esa tarea, no una
            falla en el intento.
          </p>
        </Section>

        {/* 9 */}
        <Section eyebrow="Nueve" title="Líneas de ayuda">
          <HelpLines />
        </Section>

        {/* Sources */}
        <section className="mt-12 border-t border-border/60 pt-8">
          <p className="font-body text-[11px] uppercase tracking-[0.24em] text-muted-foreground">
            Fuentes
          </p>
          <ul className="mt-4 flex flex-col gap-1.5 font-body text-[12px] leading-6 text-muted-foreground">
            <li>— Ministerio de Salud Pública (MSP), Departamento de Estadísticas Vitales, cifras 2025 presentadas el 17/07/2026.</li>
            <li>— Ley N.º 18.097 (12/01/2007), Día Nacional para la Prevención del Suicidio.</li>
            <li>— Estrategia Nacional de Prevención del Suicidio 2021-2025 (MSP · Comisión Nacional Honoraria).</li>
            <li>— Guía de Práctica Clínica para conducta suicida (MSP, 2024).</li>
            <li>— Organización Panamericana de la Salud (OPS/OMS) — Uruguay, Salud Mental.</li>
            <li>— Facultad de Psicología, Universidad de la República.</li>
            <li>— Cobertura periodística: Subrayado, El Eco Digital (17/07/2026).</li>
          </ul>
          <p className="mt-6 font-body text-[11px] italic leading-5 text-muted-foreground">
            Este informe fue elaborado con fines informativos y de sensibilización.
            No sustituye la evaluación ni el tratamiento de un profesional de la
            salud mental. Si vos o alguien que conocés está en riesgo inmediato,
            comunicate ya con la Línea Vida (0800 0767 / *0767) o con el 911.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-6">
            <Link
              to="/recursos"
              className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade"
            >
              ← Volver a Recursos
            </Link>
            <Link
              to="/"
              className="font-body text-[11px] uppercase tracking-[0.24em] text-muted-foreground hover:text-foreground no-underline echo-fade"
            >
              Ir al inicio
            </Link>
          </div>
        </section>
      </main>
      <footer className="border-t border-border/70 pb-10 pt-8">
        <div className="mx-auto flex w-full max-w-[860px] flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <p className="font-display text-[18px] italic text-foreground">Cor ad Cor</p>
          <nav className="flex flex-wrap gap-4">
            <Link to="/" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">Home</Link>
            <Link to="/recursos" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">Recursos</Link>
            <Link to="/about" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">About</Link>
            <Link to="/why" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">Why</Link>
            <Link to="/thanks" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">Thanks</Link>
            <Link to="/privacy" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">Privacy</Link>
            <Link to="/terms" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">Terms</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
};

export default Report2026;
