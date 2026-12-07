import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { QRCodeSVG } from "../../components/LazyQR";
import { getInvitation, rpc } from "../../lib/api";
import { applyTheme, DEFAULT_THEME, monogram } from "../../lib/theme";
import {
  dateParts,
  eventNotes,
  eventTitle,
  fmtLongDate,
  fmtTicketDate,
  fmtTime,
  joinNames,
  TZ,
} from "../../lib/format";
import { downloadIcs, googleCalendarUrl } from "../../lib/ics";
import { invitationUrl, whatsappUrl } from "../../lib/share";
import {
  addressForm,
  genderOf,
  invitationName,
  peopleLabel,
  personLabel,
} from "../../lib/people";
import type {
  Lang,
  PublicInvitation,
  RsvpStatus,
  TemplateId,
} from "../../lib/types";
import { ArchGlyph, Weave } from "../../components/Ornament";
import CardExport from "../../components/CardExport";
import CouplePicture from "../../components/CouplePicture";
import { COUPLE_PHOTO } from "../../lib/photo";

type Answers = Record<string, RsvpStatus>;
const key = (g: string, e: string) => `${g}:${e}`;
const todayDouala = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date());
const reducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const pad = (n: number) => String(n).padStart(2, "0");

/** Langue choisie par l'invité. localStorage peut lever une erreur dans certains navigateurs intégrés. */
function storedLang(): string | null {
  try {
    return localStorage.getItem("invite-lang");
  } catch {
    return null;
  }
}

export default function InvitationPage() {
  const { token = "" } = useParams();
  const [params] = useSearchParams();
  const preview = params.get("preview") === "1";
  const templateOverride = params.get("template") as TemplateId | null;
  const { t, i18n } = useTranslation();
  const lang: Lang = i18n.language === "en" ? "en" : "fr";

  const [data, setData] = useState<PublicInvitation | null>(null);
  const [state, setState] = useState<"loading" | "ok" | "notfound" | "offline">(
    "loading",
  );
  const [attempt, setAttempt] = useState(0);
  const [crash, setCrash] = useState<Error | null>(null);
  if (crash) throw crash;
  const [opened, setOpened] = useState(false);
  const [tearing, setTearing] = useState(false);
  const [answers, setAnswers] = useState<Answers>({});
  const [celebrate, setCelebrate] = useState(0);
  const sheetRef = useReveal(opened);

  useEffect(() => {
    (async () => {
      let d: PublicInvitation | null;
      try {
        d = await getInvitation(token, !preview);
      } catch {
        // Réseau coupé ou trop lent : ce n'est pas un lien invalide, on propose de réessayer.
        setState("offline");
        return;
      }
      if (!d) {
        setState("notfound");
        return;
      }
      try {
        applyTheme(d.settings?.theme ?? null);
        i18n.changeLanguage(storedLang() || d.invitation.language || "fr");
        const initial: Answers = {};
        (d.guests || []).forEach((g) =>
          g.rsvps?.forEach((r) => (initial[key(g.id, r.event_id)] = r.status)),
        );
        setAnswers(initial);
        setData(d);
        setState("ok");
      } catch (e) {
        // Une erreur ici laissait « Ouverture de votre invitation… » à l'écran pour toujours :
        // on la remonte à l'écran d'erreur (ErrorBoundary), qui affiche le détail.
        setCrash(e instanceof Error ? e : new Error(String(e)));
      }
    })().catch((e) => setCrash(e instanceof Error ? e : new Error(String(e))));
  }, [token, preview, i18n, attempt]);

  useEffect(() => {
    if (opened) window.scrollTo(0, 0);
  }, [opened]);

  const toggleLang = () => {
    const next = lang === "fr" ? "en" : "fr";
    try {
      localStorage.setItem("invite-lang", next);
    } catch {
      // stockage bloqué (navigateur intégré, mode privé) : la langue change quand même
    }
    i18n.changeLanguage(next);
  };

  if (state === "loading") {
    return (
      <div className="invite tpl-indigo invite--center">
        <p className="invite__loading">{t("loading")}</p>
      </div>
    );
  }
  if (state === "offline") {
    return (
      <div className="invite tpl-lin invite--center">
        <div className="notfound">
          <h1>{t("offline.title")}</h1>
          <p>{t("offline.body")}</p>
          <button
            className="btn-c"
            onClick={() => {
              setState("loading");
              setAttempt((n) => n + 1);
            }}
          >
            {t("offline.retry")}
          </button>
        </div>
      </div>
    );
  }
  if (state === "notfound" || !data) {
    return (
      <div className="invite tpl-lin invite--center">
        <div className="notfound">
          <h1>{t("notFound.title")}</h1>
          <p>{t("notFound.body")}</p>
        </div>
      </div>
    );
  }

  const tpl = templateOverride || data.invitation.template;
  const couple = data.settings.couple_names;
  const invitees = invitationName(
    { ...data.invitation, guests: data.guests },
    lang,
  );

  const tear = () => {
    setTearing(true);
    setTimeout(() => setOpened(true), reducedMotion() ? 0 : 820);
  };

  // Après l'envoi : fête (si quelqu'un vient sur place) puis défilement jusqu'au talon.
  const onSaved = (saved: Answers) => {
    const values = Object.values(saved);
    if (values.includes("yes") && !reducedMotion()) setCelebrate((n) => n + 1);
    if (values.includes("yes") || values.includes("remote")) {
      requestAnimationFrame(() =>
        document
          .getElementById("pass")
          ?.scrollIntoView({
            behavior: reducedMotion() ? "auto" : "smooth",
            block: "start",
          }),
      );
    }
  };

  return (
    <div className={`invite tpl-${tpl}`} lang={lang}>
      <button className="lang-switch" onClick={toggleLang}>
        {t("lang")}
      </button>
      {!opened ? (
        <Ticket
          data={data}
          lang={lang}
          invitees={invitees}
          tearing={tearing}
          onTear={tear}
        />
      ) : (
        <main
          className={`sheet ${COUPLE_PHOTO ? "sheet--portrait" : ""}`}
          ref={sheetRef}
        >
          <Portrait couple={couple} />
          <Poster data={data} lang={lang} />
          <Portrait couple={couple} />
          <Letter data={data} lang={lang} />
          <Agenda data={data} lang={lang} />
          <Reply
            data={data}
            token={token}
            lang={lang}
            answers={answers}
            setAnswers={setAnswers}
            preview={preview}
            onSaved={onSaved}
          />
          <Stub
            data={data}
            token={token}
            answers={answers}
            lang={lang}
            pop={celebrate}
          />
          <section className="sheet__block keep" data-reveal>
            <h2 className="sheet__title">{t("card.title")}</h2>
            <p className="muted-note">{t("card.intro")}</p>
            <CardExport
              card={{
                lang,
                template: tpl,
                theme: data.settings.theme,
                couple,
                weddingDate: data.settings.wedding_date,
                rsvpDeadline: data.settings.rsvp_deadline,
                invitees,
                admit: data.guests.length,
                events: data.events,
                url: invitationUrl(token),
              }}
              labels={{
                pdf: t("card.pdf"),
                image: t("card.image"),
                working: t("card.working"),
                error: t("card.error"),
              }}
              filename={`invitation-${couple.replace(/[^\p{L}\p{N}]+/gu, "-").toLowerCase()}`}
              buttonClass="btn-c btn-c--line"
            />
          </section>
          {data.settings.contact_phone && (
            <footer className="sheet__block contact">
              <p>{t("contact.question")}</p>
              <a
                className="btn-c btn-c--line"
                href={whatsappUrl(data.settings.contact_phone, "")}
                target="_blank"
                rel="noreferrer"
              >
                {t("contact.write")}
              </a>
            </footer>
          )}
          <Weave className="sheet__weave" count={11} />
        </main>
      )}
      {celebrate > 0 && <Celebration key={celebrate} />}
    </div>
  );
}

/**
 * Le billet fermé : un ticket de spectacle avec son talon détachable.
 * Toucher le talon le déchire et ouvre l'invitation.
 */
function Ticket(props: {
  data: PublicInvitation;
  lang: Lang;
  invitees: string;
  tearing: boolean;
  onTear: () => void;
}) {
  const { data, lang, invitees, tearing, onTear } = props;
  const { t } = useTranslation();
  const couple = data.settings.couple_names;
  const [a, b] = couple.split("&").map((s) => s.trim());
  const hasCustomName = Boolean(data.invitation.household_name?.trim());
  const count = data.guests.length;
  return (
    <section className={`ticket-stage ${tearing ? "is-tearing" : ""}`}>
      <article className="ticket">
        <div className="ticket__main">
          <div className="ticket__arch">
            <span className="ticket__mono">{monogram(couple)}</span>
          </div>
          <p className="ticket__kicker">{t("ticket.kicker")}</p>
          <p className="ticket__couple">
            {a}
            {b && <em> &amp; </em>}
            {b}
          </p>
          {data.settings.wedding_date && (
            <p className="ticket__date">
              {fmtTicketDate(data.settings.wedding_date)}
            </p>
          )}
        </div>
        <div className="ticket__perf" aria-hidden="true" />
        <button className="ticket__stub" onClick={onTear} disabled={tearing}>
          <span className="ticket__for">{t("ticket.for")}</span>
          <span className="ticket__names">{invitees}</span>
          {hasCustomName && (
            <span className="ticket__members">
              {peopleLabel(data.guests, lang)}
            </span>
          )}
          <span className="ticket__admit">{t("ticket.admit", { count })}</span>
          <span className="ticket__cta">
            {t("ticket.open")}
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d="M6 4l6 6-6 6" />
            </svg>
          </span>
        </button>
      </article>
      <p className="ticket__hint" aria-hidden="true">
        {t("ticket.hint")}
      </p>
      {/* Téléchargement discret de la photo pendant que l'invité regarde son billet. */}
      <div hidden>
        <CouplePicture alt="" />
      </div>
    </section>
  );
}

/** Apparition au défilement : les éléments [data-reveal] reçoivent .is-visible en entrant à l'écran. */
function useReveal(active: boolean) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!active || !root) return;
    const items = Array.from(
      root.querySelectorAll<HTMLElement>("[data-reveal]"),
    );
    if (!("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    root.classList.add("reveal-on");
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("is-visible");
            io.unobserve(en.target);
          }
        }),
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
    );
    items.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [active]);
  return ref;
}

/** Pluie de petites arches (terre cuite, argile, marine) après une réponse positive (≈ 2 s). */
function Celebration() {
  const [done, setDone] = useState(false);
  const pieces = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        left: `${(i * 41 + 7) % 100}%`,
        delay: `${(i % 8) * 0.08}s`,
        drift: `${((i * 59) % 140) - 70}px`,
        spin: `${((i * 83) % 360) - 180}deg`,
        size: 10 + ((i * 7) % 12),
        tone: i % 3,
      })),
    [],
  );
  useEffect(() => {
    const timer = setTimeout(() => setDone(true), 2600);
    return () => clearTimeout(timer);
  }, []);
  if (done) return null;
  return (
    <div className="celebration" aria-hidden="true">
      {pieces.map((p, i) => (
        <span
          key={i}
          className={`celebration__piece tone-${p.tone}`}
          style={
            {
              left: p.left,
              animationDelay: p.delay,
              "--drift": p.drift,
              "--spin": p.spin,
            } as CSSProperties
          }
        >
          <ArchGlyph size={p.size} />
        </span>
      ))}
    </div>
  );
}

/** L'affiche : la date dans une arche de terre cuite, les prénoms posés sur son seuil. */
function Poster({ data, lang }: { data: PublicInvitation; lang: Lang }) {
  const { t } = useTranslation();
  const date = data.settings.wedding_date;
  const parts = dateParts(date, lang);
  let countdown = "";
  if (date) {
    const days = Math.round(
      (Date.parse(date) - Date.parse(todayDouala())) / 86400000,
    );
    countdown =
      days > 0
        ? t("hero.days", { count: days })
        : days === 0
          ? t("hero.today")
          : t("hero.past");
  }
  const [a, b] = data.settings.couple_names.split("&").map((s) => s.trim());
  return (
    <header className="poster">
      {/* <div className="poster__arch">
        {parts ? (
          <p className="poster__date" aria-label={fmtLongDate(date, lang)}>
            <span className="poster__weekday" aria-hidden="true">{parts.weekday}</span>
            <span className="poster__day" aria-hidden="true">{parts.day}</span>
            <span className="poster__month" aria-hidden="true">{parts.month} {parts.year}</span>
          </p>
        ) : (
          <span className="poster__mono" aria-hidden="true">{monogram(data.settings.couple_names)}</span>
        )}
        <Weave className="poster__weave" count={7} />
      </div> */}
      <h1 className="poster__names">
        <span className="poster__name">{a}</span>
        {b && (
          <span className="poster__name">
            <span className="poster__amp">&amp;</span> {b}
          </span>
        )}
      </h1>
      <p className="poster__invite">{t("hero.invite")}</p>
      {countdown && (
        <p className="poster__countdown">
          <ArchGlyph size={10} />
          {countdown}
        </p>
      )}
    </header>
  );
}

/**
 * La photo des mariés dans une arche, doublée d'un filet en terre cuite décalé.
 * Sur téléphone elle suit l'affiche, décalée à droite ; sur grand écran elle occupe la colonne
 * de gauche et reste visible pendant la lecture.
 */
function Portrait({ couple }: { couple: string }) {
  const { t } = useTranslation();
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  if (!COUPLE_PHOTO) return null;
  return (
    <figure className={`portrait ${ready ? "is-ready" : ""}`}>
      <div
        className="portrait__frame"
        style={{ backgroundImage: `url(${COUPLE_PHOTO.blur})` }}
      >
        <CouplePicture
          className="portrait__img"
          alt={t("portrait.alt", { couple })}
          onReady={onReady}
        />
      </div>
      <Weave className="portrait__weave" count={5} />
    </figure>
  );
}

/** Le mot des mariés, comme une lettre : salutation, texte, mot personnel, signature. */
function Letter({ data, lang }: { data: PublicInvitation; lang: Lang }) {
  const { t } = useTranslation();
  const welcome =
    lang === "en" ? data.settings.welcome_en : data.settings.welcome_fr;
  const names = joinNames(
    data.guests.map((g) => g.full_name),
    lang,
  );
  return (
    <section className="sheet__block letter" data-reveal>
      <p className="letter__dear">
        {t(`dear.${addressForm(data.guests)}`)} {names},
      </p>
      {welcome && <p className="letter__text">{welcome}</p>}
      {data.invitation.message && (
        <blockquote className="letter__quote">
          <p>{data.invitation.message}</p>
        </blockquote>
      )}
      <p className="letter__sign">{data.settings.couple_names}</p>
    </section>
  );
}

/** Le programme : chaque moment est une étape, l'heure en grand chiffres sur un filet. */
function Agenda({ data, lang }: { data: PublicInvitation; lang: Lang }) {
  const { t } = useTranslation();
  const couple = data.settings.couple_names;
  const total = data.events.length;
  return (
    <section className="sheet__block agenda">
      <h2 className="sheet__title" data-reveal>
        {t("program.title")}
      </h2>
      <ol className="agenda__list">
        {data.events.map((e, i) => (
          <li
            key={e.id}
            className="stop"
            data-reveal
            style={{ "--i": i } as CSSProperties}
          >
            <div className="stop__head">
              <time className="stop__time">{fmtTime(e.starts_at, lang)}</time>
              <span className="stop__rule" aria-hidden="true" />
              {total > 1 && (
                <span className="stop__index" aria-hidden="true">
                  {pad(i + 1)}
                </span>
              )}
            </div>
            <h3 className="stop__title">{eventTitle(e, lang)}</h3>
            {(e.venue_name || e.address) && (
              <p className="stop__place">
                {e.venue_name && <strong>{e.venue_name}</strong>}
                {e.venue_name && e.address && <br />}
                {e.address}
              </p>
            )}
            {eventNotes(e, lang) && (
              <p className="stop__notes">{eventNotes(e, lang)}</p>
            )}
            <div className="stop__links">
              {e.stream_url && (
                <a
                  className="chip"
                  href={e.stream_url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {t("program.stream")}
                </a>
              )}
              {e.map_url && (
                <a
                  className="chip"
                  href={e.map_url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {t("program.route")}
                </a>
              )}
              <a
                className="chip"
                href={googleCalendarUrl(e, lang, couple)}
                target="_blank"
                rel="noreferrer"
              >
                {t("program.addGoogle")}
              </a>
            </div>
          </li>
        ))}
      </ol>
      <button
        className="btn-c btn-c--line"
        onClick={() => downloadIcs(data.events, lang, couple)}
      >
        {t("program.addAll")}
      </button>
    </section>
  );
}

function Reply(props: {
  data: PublicInvitation;
  token: string;
  lang: Lang;
  answers: Answers;
  setAnswers: (a: Answers) => void;
  preview: boolean;
  onSaved: (a: Answers) => void;
}) {
  const { data, token, lang, answers, setAnswers, preview, onSaved } = props;
  const { t } = useTranslation();
  const [draft, setDraft] = useState<Answers>(answers);
  const [status, setStatus] = useState<
    "idle" | "sending" | "saved" | "previewSaved" | "error" | "incomplete"
  >("idle");
  const count = data.guests.length;
  const hasStream = data.events.some((e) => e.stream_url);
  const deadline = data.settings.rsvp_deadline;
  const closed = Boolean(deadline && todayDouala() > deadline);
  const alreadyAnswered = Object.keys(answers).length > 0;

  useEffect(() => setDraft(answers), [answers]);

  const total = data.guests.length * data.events.length;
  const done = useMemo(
    () =>
      data.guests.reduce(
        (n, g) => n + data.events.filter((e) => draft[key(g.id, e.id)]).length,
        0,
      ),
    [draft, data],
  );
  const complete = done === total;

  const setOne = (g: string, e: string, v: RsvpStatus) => {
    setDraft({ ...draft, [key(g, e)]: v });
    setStatus("idle");
  };

  const allYes = () => {
    const next: Answers = {};
    data.guests.forEach((g) =>
      data.events.forEach((e) => (next[key(g.id, e.id)] = "yes")),
    );
    setDraft(next);
    setStatus("idle");
  };

  const submit = async () => {
    if (!complete) return setStatus("incomplete");
    if (preview) {
      // En aperçu rien n'est enregistré, mais on montre le talon comme le verra l'invité.
      setAnswers(draft);
      setStatus("previewSaved");
      onSaved(draft);
      return;
    }
    setStatus("sending");
    const payload = Object.entries(draft).map(([k, status]) => {
      const [guest_id, event_id] = k.split(":");
      return { guest_id, event_id, status };
    });
    try {
      await rpc<boolean>("submit_rsvp", { p_token: token, p_answers: payload });
    } catch {
      return setStatus("error");
    }
    setAnswers(draft);
    setStatus("saved");
    onSaved(draft);
  };

  return (
    <section className="sheet__block reply" data-reveal>
      <h2 className="sheet__title">{t("rsvp.title")}</h2>
      {closed ? (
        <p className="muted-note">{t("rsvp.closed")}</p>
      ) : (
        <>
          <p>{t("rsvp.intro", { count })}</p>
          {hasStream && <p className="muted-note">{t("rsvp.remoteHint")}</p>}
          {deadline && (
            <p className="reply__deadline">
              {t("rsvp.deadline", { date: fmtLongDate(deadline, lang) })}
            </p>
          )}
          {total > 1 && (
            <button className="link-btn reply__all" onClick={allYes}>
              {t("rsvp.allYes", { count })}
            </button>
          )}
          <div className="reply__people">
            {data.guests.map((g) => (
              <fieldset key={g.id} className="person">
                <legend className="person__name">
                  {personLabel(g, lang)}{" "}
                  {g.is_child && <span className="tag">{t("rsvp.child")}</span>}
                </legend>
                {data.events.map((e) => {
                  const v = draft[key(g.id, e.id)];
                  const name = `r-${g.id}-${e.id}`;
                  const label = `${g.full_name} – ${eventTitle(e, lang)}`;
                  const opt = (value: RsvpStatus, text: string) => (
                    <label
                      className={`opt opt--${value} ${v === value ? "is-on" : ""}`}
                    >
                      <input
                        type="radio"
                        name={name}
                        checked={v === value}
                        onChange={() => setOne(g.id, e.id, value)}
                      />
                      <span>{text}</span>
                    </label>
                  );
                  return (
                    <div
                      key={e.id}
                      className={`person__row ${v ? "" : "is-todo"}`}
                    >
                      <p className="person__event">
                        <span className="person__what">
                          {eventTitle(e, lang)}
                        </span>
                        <span className="person__time">
                          {fmtTime(e.starts_at, lang)}
                        </span>
                      </p>
                      <div
                        className="opts"
                        role="radiogroup"
                        aria-label={label}
                      >
                        {opt("yes", t(`rsvp.yes_${genderOf(g)}`))}
                        {e.stream_url && opt("remote", t("rsvp.remote"))}
                        {opt("no", t(`rsvp.no_${genderOf(g)}`))}
                      </div>
                    </div>
                  );
                })}
              </fieldset>
            ))}
          </div>
          {total > 1 && (
            <div className={`reply__progress ${complete ? "is-complete" : ""}`}>
              <span className="reply__bar" aria-hidden="true">
                <span style={{ width: `${(done / total) * 100}%` }} />
              </span>
              <span>
                {complete
                  ? t("rsvp.ready")
                  : t("rsvp.progress", { done, total })}
              </span>
            </div>
          )}
          <button
            className="btn-c"
            onClick={submit}
            disabled={status === "sending"}
          >
            {status === "sending"
              ? t("rsvp.sending")
              : alreadyAnswered
                ? t("rsvp.update", { count })
                : t("rsvp.submit", { count })}
          </button>
          <p className="reply__status" role="status" aria-live="polite">
            {status === "saved" && t("rsvp.saved")}
            {status === "previewSaved" && t("rsvp.previewSaved")}
            {status === "incomplete" && t("rsvp.incomplete", { count })}
            {status === "error" && t("rsvp.error")}
          </p>
        </>
      )}
    </section>
  );
}

/** Le talon d'entrée : la partie détachée du billet, avec le QR code à présenter à l'accueil. */
function Stub(props: {
  data: PublicInvitation;
  token: string;
  answers: Answers;
  lang: Lang;
  pop: number;
}) {
  const { data, token, answers, lang, pop } = props;
  const { t } = useTranslation();
  const said = (g: string, v: RsvpStatus) =>
    data.events.some((e) => answers[key(g, e.id)] === v);
  const onSite = data.guests.filter((g) => said(g.id, "yes"));
  const online = data.guests.some((g) => said(g.id, "remote"));
  const answered = Object.keys(answers).length > 0;
  const tables = Array.from(
    new Set(onSite.map((g) => g.table_label).filter(Boolean)),
  );
  const ink = { ...DEFAULT_THEME, ...(data.settings.theme || {}) }.navy;
  return (
    <section className="sheet__block stub" id="pass" data-reveal>
      <h2 className="sheet__title">{t("pass.title")}</h2>
      {onSite.length > 0 ? (
        <div
          key={pop}
          className={`stub__ticket ${pop ? "stub__ticket--pop" : ""}`}
        >
          <div className="stub__qr">
            <Suspense
              fallback={<span className="stub__qr-wait" aria-hidden="true" />}
            >
              <QRCodeSVG
                value={invitationUrl(token)}
                size={168}
                level="M"
                bgColor="#FFFFFF"
                fgColor={ink}
                marginSize={2}
              />
            </Suspense>
          </div>
          <div className="stub__info">
            <p className="stub__who">{peopleLabel(onSite, lang)}</p>
            {tables.length > 0 && (
              <p className="stub__table">
                <span>{t("pass.table")}</span> {tables.join(", ")}
              </p>
            )}
            <p className="stub__hint">
              {t("pass.hint", { count: onSite.length })}
            </p>
            {online && <p className="stub__hint">{t("pass.remote")}</p>}
          </div>
        </div>
      ) : (
        <p className="muted-note">
          {online
            ? t("pass.remote")
            : answered
              ? t("pass.declined")
              : t("pass.pending")}
        </p>
      )}
    </section>
  );
}
