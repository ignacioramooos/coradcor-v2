import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FileText, RefreshCw, Trash2, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import SiteHeader, { SiteFooter } from "@/components/echo/SiteHeader";
import { supabase } from "@/integrations/supabase/client";
import { useSiteUser } from "@/hooks/use-site-user";
import { detectCrisisKeywords } from "@/lib/crisis-detector";
import { fetchBook, fetchBooks, fetchDailyQuote, fetchRandomQuote, type MarcusQuote } from "@/lib/philosophers/marcus";

interface Post {
  id: string;
  user_id: string;
  author_name: string | null;
  title: string;
  body: string | null;
  file_path: string | null;
  file_name: string | null;
  created_at: string;
}
interface Comment {
  id: string;
  post_id: string;
  user_id: string;
  author_name: string | null;
  body: string;
  created_at: string;
}

const MAX_FILE = 10 * 1024 * 1024;
const ACCEPT = ".pdf,.docx,.doc,.txt,.md";
const kicker = "font-body text-[11px] uppercase tracking-[0.24em] text-muted-foreground";
const inputCls = "w-full rounded-xl border border-border/70 bg-background/70 px-4 py-2.5 font-body text-[13px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring/30";

const QuoteCard = ({ q, large }: { q: MarcusQuote; large?: boolean }) => (
  <figure>
    <blockquote className={`font-display italic leading-[1.25] text-foreground ${large ? "text-[26px] sm:text-[32px]" : "text-[17px]"}`}>
      “{q.text}”
    </blockquote>
    <figcaption className="mt-2 font-body text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
      Meditaciones {q.roman}.{q.point}
    </figcaption>
  </figure>
);

const MarcusSection = () => {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [random, setRandom] = useState<MarcusQuote | null>(null);
  const [book, setBook] = useState<number | null>(null);
  const daily = useQuery({ queryKey: ["marcus", "daily"], queryFn: fetchDailyQuote, staleTime: 3600_000 });
  const books = useQuery({ queryKey: ["marcus", "books"], queryFn: fetchBooks, staleTime: Infinity });
  const points = useQuery({ queryKey: ["marcus", "book", book], queryFn: () => fetchBook(book as number), enabled: book !== null, staleTime: Infinity });

  const another = async () => {
    try {
      setRandom(await qc.fetchQuery({ queryKey: ["marcus", "random", Date.now()], queryFn: fetchRandomQuote }));
    } catch {
      toast.error(t("site.philosophy.error"));
    }
  };
  const shown = random ?? daily.data;

  return (
    <section className="mt-12">
      <p className={kicker}>{t("site.philosophy.marcus")}</p>
      <div className="echo-paper mt-4 rounded-[var(--radius)] border border-border/70 bg-card/60 px-6 py-8 sm:px-10">
        <p className="font-body text-[10px] uppercase tracking-[0.22em] text-primary">{random ? t("site.philosophy.marcus") : t("site.philosophy.daily")}</p>
        <div className="mt-4 min-h-[90px]">
          {shown ? <QuoteCard q={shown} large /> : <p className="font-body text-[13px] text-muted-foreground">{daily.isError ? t("site.philosophy.error") : t("site.philosophy.loading")}</p>}
        </div>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <button onClick={another} className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-background/70 px-4 py-2 font-body text-[11px] uppercase tracking-[0.18em] text-foreground echo-fade hover:border-primary/50">
            <RefreshCw size={12} strokeWidth={1.6} /> {t("site.philosophy.another")}
          </button>
          <span className="font-body text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{t("site.philosophy.original")}</span>
        </div>
      </div>

      <p className={`${kicker} mt-10`}>{t("site.philosophy.browse")}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {(books.data ?? []).map((b) => (
          <button
            key={b.book}
            onClick={() => setBook(book === b.book ? null : b.book)}
            className={`rounded-full border px-3.5 py-1.5 font-body text-[12px] echo-fade ${book === b.book ? "border-primary bg-primary text-primary-foreground" : "border-border/70 bg-background/60 text-foreground hover:border-primary/40"}`}
          >
            {t("site.philosophy.book")} {b.roman} <span className="opacity-60">· {b.quoteCount}</span>
          </button>
        ))}
      </div>
      {book !== null && (
        <div className="mt-5 flex max-h-[520px] flex-col gap-5 overflow-y-auto rounded-[var(--radius)] border border-border/60 bg-background/50 px-5 py-5">
          {points.isLoading && <p className="font-body text-[13px] text-muted-foreground">{t("site.philosophy.loading")}</p>}
          {points.data?.map((p) => <QuoteCard key={p.id} q={p} />)}
        </div>
      )}
    </section>
  );
};

const CrisisNotice = () => {
  const { t } = useTranslation();
  return (
    <div className="mt-3 rounded-xl border border-destructive/30 bg-destructive/[0.05] px-4 py-3 font-body text-[12px] leading-6 text-foreground">
      {t("site.philosophy.crisis")}{" "}
      <Link to="/recursos" className="underline underline-offset-4">{t("site.philosophy.seeHelp")}</Link>
    </div>
  );
};

const PostItem = ({ post, userId, username, onDeleted }: { post: Post; userId: string | null; username: string | null; onDeleted: () => void }) => {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [comments, setComments] = useState<Comment[] | null>(null);
  const [draft, setDraft] = useState("");
  const long = (post.body?.length ?? 0) > 420;

  const loadComments = async () => {
    const { data } = await supabase.from("philosophy_comments").select("*").eq("post_id", post.id).order("created_at");
    setComments((data as Comment[]) ?? []);
  };
  const openDoc = async () => {
    if (!post.file_path) return;
    const { data, error } = await supabase.storage.from("philosophy-docs").createSignedUrl(post.file_path, 3600);
    if (error || !data) return toast.error(t("site.philosophy.failed"));
    window.open(data.signedUrl, "_blank", "noopener");
  };
  const remove = async () => {
    if (!confirm) { setConfirm(true); setTimeout(() => setConfirm(false), 3000); return; }
    if (post.file_path) await supabase.storage.from("philosophy-docs").remove([post.file_path]);
    const { error } = await supabase.from("philosophy_posts").delete().eq("id", post.id);
    if (error) toast.error(t("site.philosophy.failed")); else onDeleted();
  };
  const sendComment = async () => {
    const body = draft.trim().slice(0, 1000);
    if (!body || !userId) return;
    const { error } = await supabase.from("philosophy_comments").insert({ post_id: post.id, user_id: userId, author_name: username, body });
    if (error) return toast.error(t("site.philosophy.failed"));
    setDraft("");
    loadComments();
  };

  return (
    <article className="echo-paper rounded-[var(--radius)] border border-border/70 bg-card/50 px-5 py-5 sm:px-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-display text-[22px] italic leading-tight text-foreground">{post.title}</h3>
          <p className="mt-1 font-body text-[11px] text-muted-foreground">
            {t("site.philosophy.by")} {post.author_name || t("site.thanks.anon")} · {new Date(post.created_at).toLocaleDateString(i18n.language)}
          </p>
        </div>
        {userId === post.user_id && (
          <button onClick={remove} className="inline-flex items-center gap-1 font-body text-[11px] text-muted-foreground echo-fade hover:text-destructive">
            <Trash2 size={12} /> {confirm ? t("site.philosophy.confirmDelete") : t("site.philosophy.delete")}
          </button>
        )}
      </div>
      {post.body && (
        <div className="mt-3">
          <p className={`whitespace-pre-wrap font-body text-[13px] leading-7 text-foreground ${!open && long ? "line-clamp-6" : ""}`}>{post.body}</p>
          {long && (
            <button onClick={() => setOpen(!open)} className="mt-1 font-body text-[11px] uppercase tracking-[0.18em] text-primary echo-fade">
              {open ? t("site.philosophy.showLess") : t("site.philosophy.readMore")}
            </button>
          )}
        </div>
      )}
      <div className="mt-4 flex flex-wrap gap-3">
        {post.file_path && (
          <button onClick={openDoc} className="inline-flex items-center gap-2 rounded-full border border-border/70 px-3 py-1.5 font-body text-[12px] text-foreground echo-fade hover:border-primary/40">
            <FileText size={13} strokeWidth={1.6} /> {post.file_name || t("site.philosophy.openDoc")}
          </button>
        )}
        <button onClick={() => (comments ? setComments(null) : loadComments())} className="inline-flex items-center gap-2 font-body text-[12px] text-muted-foreground echo-fade hover:text-foreground">
          <MessageCircle size={13} strokeWidth={1.6} /> {t("site.philosophy.comments")}
        </button>
      </div>
      {comments && (
        <div className="mt-4 border-t border-border/50 pt-4">
          <ul className="flex flex-col gap-3">
            {comments.map((c) => (
              <li key={c.id} className="font-body text-[12px] leading-6 text-foreground">
                <span className="text-muted-foreground">{c.author_name || t("site.thanks.anon")}:</span> {c.body}
              </li>
            ))}
          </ul>
          {userId && (
            <>
              <div className="mt-3 flex gap-2">
                <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={1000} placeholder={t("site.philosophy.addComment")} className={inputCls} />
                <button onClick={sendComment} className="rounded-full bg-primary px-4 font-body text-[12px] text-primary-foreground">{t("site.philosophy.send")}</button>
              </div>
              {detectCrisisKeywords(draft) && <CrisisNotice />}
            </>
          )}
        </div>
      )}
    </article>
  );
};

const Forum = () => {
  const { t } = useTranslation();
  const { user } = useSiteUser();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    if (!user) { setPosts([]); setLoading(false); return; }
    const { data } = await supabase.from("philosophy_posts").select("*").order("created_at", { ascending: false }).limit(100);
    setPosts((data as Post[]) ?? []);
    setLoading(false);
  };
  useEffect(() => { load(); }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const publish = async () => {
    if (!user) return;
    if (!title.trim() || (!body.trim() && !file)) return toast.error(t("site.philosophy.needTitle"));
    if (file && file.size > MAX_FILE) return toast.error(t("site.philosophy.fileTooBig"));
    setBusy(true);
    try {
      let file_path: string | null = null;
      if (file) {
        const safe = file.name.replace(/[^\w.\-]+/g, "_");
        file_path = `${user.id}/${Date.now()}-${safe}`;
        const { error } = await supabase.storage.from("philosophy-docs").upload(file_path, file);
        if (error) throw error;
      }
      const { error } = await supabase.from("philosophy_posts").insert({
        user_id: user.id, author_name: user.username, title: title.trim().slice(0, 160), body: body.trim().slice(0, 20000) || null, file_path, file_name: file?.name ?? null,
      });
      if (error) throw error;
      setTitle(""); setBody(""); setFile(null);
      toast.success(t("site.philosophy.posted"));
      load();
    } catch {
      toast.error(t("site.philosophy.failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-16 border-t border-border/70 pt-12">
      <p className={kicker}>{t("site.philosophy.forum")}</p>
      <p className="mt-3 max-w-[560px] font-body text-[13px] leading-7 text-muted-foreground">{t("site.philosophy.forumSub")}</p>

      {user ? (
        <div className="echo-paper mt-6 flex flex-col gap-3 rounded-[var(--radius)] border border-border/70 bg-card/50 px-5 py-5">
          <p className="font-display text-[20px] italic text-foreground">{t("site.philosophy.newPost")}</p>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} placeholder={t("site.philosophy.titleLabel")} className={inputCls} />
          <textarea value={body} onChange={(e) => setBody(e.target.value)} maxLength={20000} rows={6} placeholder={t("site.philosophy.bodyLabel")} className={`${inputCls} resize-y leading-7`} />
          {detectCrisisKeywords(`${title} ${body}`) && <CrisisNotice />}
          <label className="font-body text-[12px] text-muted-foreground">
            {t("site.philosophy.fileLabel")}
            <input type="file" accept={ACCEPT} onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="mt-2 block w-full font-body text-[12px] text-foreground file:mr-3 file:rounded-full file:border-0 file:bg-muted file:px-3 file:py-1.5 file:text-foreground" />
          </label>
          <div>
            <button onClick={publish} disabled={busy} className="rounded-full bg-primary px-6 py-2.5 font-body text-[12px] text-primary-foreground disabled:opacity-60">
              {busy ? t("site.philosophy.publishing") : t("site.philosophy.publish")}
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-6 rounded-[var(--radius)] border border-border/70 bg-card/40 px-5 py-4 font-body text-[13px] text-foreground">
          {t("site.philosophy.signInToPost")}{" "}
          <Link to="/login" className="underline underline-offset-4">{t("site.philosophy.signIn")}</Link>
        </div>
      )}

      <div className="mt-8 flex flex-col gap-4">
        {!user ? null : loading ? (
          <p className="font-body text-[13px] text-muted-foreground">{t("site.philosophy.loading")}</p>
        ) : posts.length === 0 ? (
          <p className="font-display text-[18px] italic text-muted-foreground">{t("site.philosophy.noPosts")}</p>
        ) : (
          posts.map((p) => <PostItem key={p.id} post={p} userId={user?.id ?? null} username={user?.username ?? null} onDeleted={load} />)
        )}
      </div>
    </section>
  );
};

const Philosophy = () => {
  const { t } = useTranslation();
  useEffect(() => { document.title = `${t("site.philosophy.eyebrow")} | Cor ad Cor`; }, [t]);
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader maxWidth="max-w-[860px]" />
      <main className="mx-auto w-full max-w-[860px] px-4 py-12 sm:px-6 sm:py-16">
        <p className="font-body text-[11px] uppercase tracking-[0.28em] text-muted-foreground">{t("site.philosophy.eyebrow")}</p>
        <h1 className="mt-4 font-display text-[40px] italic leading-[1.05] text-foreground sm:text-[52px]">{t("site.philosophy.title")}</h1>
        <p className="mt-5 max-w-[560px] font-body text-[13px] leading-7 text-muted-foreground sm:text-[14px]">{t("site.philosophy.sub")}</p>
        <MarcusSection />
        <Forum />
      </main>
      <SiteFooter />
    </div>
  );
};

export default Philosophy;
