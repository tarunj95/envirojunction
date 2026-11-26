"use client";

import React, { useState, useEffect, useRef, Suspense } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Search,
  Home,
  Briefcase,
  FileText,
  Newspaper,
  Users,
  Menu,
  PlusCircle,
  ShieldCheck,
  Building2,
  X,
  Loader2,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import { cn } from "@/lib/utils";
import { handleLogout } from "@/utils/auth";
import { useUser } from "@auth0/nextjs-auth0/client";
import { useUserRole } from "@/hooks/use-user-role";
import api from "@/utils/api";
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";

const navItems = [
  { href: "/", label: "Home", icon: Home },
  { href: "/jobs", label: "Jobs", icon: Briefcase },
  { href: "/tenders", label: "Tenders", icon: FileText },
  { href: "/news", label: "News", icon: Newspaper },
  { href: "/professionals", label: "Professionals", icon: Users },
];

interface SearchItem {
  id: string;
  title: string;
  type: "news" | "job" | "tender" | "talent";
  subtitle?: string;
  tag?: string;
  date?: string;
  url: string;
  image?: string;
}

export function getSearchPlaceholder(pathname: string): string {
  if (!pathname || pathname === "/") return "Search...";
  if (pathname.startsWith("/news")) return "Search news...";
  if (pathname.startsWith("/jobs")) return "Search jobs...";
  if (pathname.startsWith("/tenders")) return "Search tenders...";
  if (pathname.startsWith("/professionals")) return "Search professionals...";
  return "Search...";
}

function getDefaultTab(pathname: string): "all" | "news" | "jobs" | "tenders" | "talent" {
  if (pathname?.startsWith("/news")) return "news";
  if (pathname?.startsWith("/jobs")) return "jobs";
  if (pathname?.startsWith("/tenders")) return "tenders";
  if (pathname?.startsWith("/professionals")) return "talent";
  return "all";
}

function HeaderSearch({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [headerSearch, setHeaderSearch] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"all" | "news" | "jobs" | "tenders" | "talent">(() => getDefaultTab(pathname));

  const [newsResults, setNewsResults] = useState<SearchItem[]>([]);
  const [jobsResults, setJobsResults] = useState<SearchItem[]>([]);
  const [tendersResults, setTendersResults] = useState<SearchItem[]>([]);
  const [talentResults, setTalentResults] = useState<SearchItem[]>([]);
  const [counts, setCounts] = useState({ news: 0, jobs: 0, tenders: 0, talent: 0 });

  const containerRef = useRef<HTMLDivElement>(null);
  const searchPlaceholder = getSearchPlaceholder(pathname);

  useEffect(() => {
    setActiveTab(getDefaultTab(pathname));
  }, [pathname]);

  useEffect(() => {
    const q = searchParams.get("search");
    if (q) setHeaderSearch(q);
  }, [searchParams]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(headerSearch.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [headerSearch]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (debouncedQuery.length < 2) {
      setNewsResults([]);
      setJobsResults([]);
      setTendersResults([]);
      setTalentResults([]);
      setCounts({ news: 0, jobs: 0, tenders: 0, talent: 0 });
      setLoading(false);
      return;
    }

    let isCancelled = false;
    setLoading(true);
    setIsOpen(true);

    const fetchAll = async () => {
      try {
        const [newsRes, jobsRes, tendersRes, usersRes] = await Promise.allSettled([
          api.get("/news", { params: { search: debouncedQuery, limit: 5 } }),
          api.get("/jobs", { params: { search: debouncedQuery, limit: 5 } }),
          api.get("/tenders", { params: { search: debouncedQuery, limit: 5 } }),
          api.get("/users", { params: { search: debouncedQuery, limit: 5 } }),
        ]);

        if (isCancelled) return;

        let newsItems: SearchItem[] = [];
        let newsTotal = 0;
        if (newsRes.status === "fulfilled" && newsRes.value?.data) {
          const raw = newsRes.value.data.data || [];
          newsTotal = newsRes.value.data.pagination?.total || raw.length;
          newsItems = raw.map((item: any) => {
            const rawDate = item.createdAt || item.date || item.updatedAt;
            let dateStr = "";
            if (rawDate) {
              try {
                dateStr = new Date(rawDate).toLocaleDateString("en-GB", {
                  day: "2-digit",
                  month: "short",
                });
              } catch (_) {}
            }
            return {
              id: item._id || String(item.id),
              title: item.title,
              type: "news" as const,
              subtitle: item.author || item.source_name || "EnviroJunction News",
              tag: item.category || item.domain_category || "Sustainability",
              date: dateStr,
              url: `/news?search=${encodeURIComponent(item.title)}&articleId=${item._id || item.id}`,
              image: item.image || item.image_url || item.imageUrl || "",
            };
          });
        }

        let jobsItems: SearchItem[] = [];
        let jobsTotal = 0;
        if (jobsRes.status === "fulfilled" && jobsRes.value?.data) {
          const raw = jobsRes.value.data.data || [];
          jobsTotal = jobsRes.value.data.pagination?.total || raw.length;
          jobsItems = raw.map((item: any) => ({
            id: item._id || String(item.id),
            title: item.title,
            type: "job" as const,
            subtitle: item.organisation || item.company || "Hiring Organisation",
            tag: item.job_type || item.location || "Job",
            url: `/jobs/${item._id || item.id}`,
          }));
        }

        let tendersItems: SearchItem[] = [];
        let tendersTotal = 0;
        if (tendersRes.status === "fulfilled" && tendersRes.value?.data) {
          const raw = tendersRes.value.data.data || [];
          tendersTotal = tendersRes.value.data.pagination?.total || raw.length;
          tendersItems = raw.map((item: any) => ({
            id: item._id || String(item.id),
            title: item.title,
            type: "tender" as const,
            subtitle: item.organisation || item.sector || "Tender Authority",
            tag: item.location || "Tender",
            url: `/tenders/${item._id || item.id}`,
          }));
        }

        let talentItems: SearchItem[] = [];
        let talentTotal = 0;
        if (usersRes.status === "fulfilled" && usersRes.value?.data) {
          const raw = usersRes.value.data.data || (Array.isArray(usersRes.value.data) ? usersRes.value.data : []);
          talentTotal = usersRes.value.data.pagination?.total || raw.length;
          talentItems = raw.slice(0, 5).map((item: any) => ({
            id: item._id || String(item.id),
            title: item.name || item.fullName || "Professional",
            type: "talent" as const,
            subtitle: item.headline || item.title || item.role || (item.skills && item.skills.join(", ")) || "Sustainability Specialist",
            tag: item.role || "Talent",
            url: `/professionals/${item._id || item.id}`,
            image: item.avatar || item.picture || "",
          }));
        }

        setNewsResults(newsItems);
        setJobsResults(jobsItems);
        setTendersResults(tendersItems);
        setTalentResults(talentItems);
        setCounts({
          news: newsTotal,
          jobs: jobsTotal,
          tenders: tendersTotal,
          talent: talentTotal,
        });
      } catch (err) {
        console.error("Header search error:", err);
      } finally {
        if (!isCancelled) setLoading(false);
      }
    };

    fetchAll();

    return () => {
      isCancelled = true;
    };
  }, [debouncedQuery]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const query = headerSearch.trim();
    if (!query) return;

    setIsOpen(false);
    if (onNavigate) onNavigate();

    if (activeTab === "news") {
      router.push(`/news?search=${encodeURIComponent(query)}`);
      return;
    }
    if (activeTab === "jobs") {
      router.push(`/jobs?search=${encodeURIComponent(query)}`);
      return;
    }
    if (activeTab === "tenders") {
      router.push(`/tenders?search=${encodeURIComponent(query)}`);
      return;
    }
    if (activeTab === "talent") {
      router.push(`/professionals?search=${encodeURIComponent(query)}`);
      return;
    }

    if (["/jobs", "/tenders", "/news", "/professionals"].includes(pathname)) {
      router.push(`${pathname}?search=${encodeURIComponent(query)}`);
    } else if (pathname === "/") {
      router.push(`/?search=${encodeURIComponent(query)}`);
    } else {
      if (counts.news > 0 && counts.jobs === 0) {
        router.push(`/news?search=${encodeURIComponent(query)}`);
      } else {
        router.push(`/jobs?search=${encodeURIComponent(query)}`);
      }
    }
  };

  const handleClear = () => {
    setHeaderSearch("");
    setDebouncedQuery("");
    setIsOpen(false);
  };

  const totalMatches = counts.news + counts.jobs + counts.tenders + counts.talent;

  return (
    <div ref={containerRef} className="relative flex-1 w-full">
      <form onSubmit={handleSearchSubmit} className="relative flex-1 w-full">
        <Search
          onClick={handleSearchSubmit}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400 cursor-pointer hover:text-[#00B660] transition-colors"
        />
        <Input
          type="search"
          placeholder={searchPlaceholder}
          value={headerSearch}
          onChange={(e) => setHeaderSearch(e.target.value)}
          onFocus={() => {
            if (headerSearch.trim().length >= 2) setIsOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") setIsOpen(false);
          }}
          className="w-full rounded-xl bg-gray-50 border-gray-100 pl-10 pr-9 h-11 focus:ring-[#00B660] focus:border-[#00B660] text-sm"
        />
        {headerSearch && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors p-1"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </form>

      {/* Live Dropdown Results Modal */}
      {isOpen && debouncedQuery.length >= 2 && (
        <div className="absolute left-0 right-0 sm:right-auto sm:w-[480px] md:w-[520px] top-full mt-2 bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden z-50 max-h-[80vh] flex flex-col animate-in fade-in-0 zoom-in-95">
          {/* Header tabs */}
          <div className="p-2 border-b border-gray-100 bg-gray-50/70 flex items-center gap-1 overflow-x-auto text-xs">
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              className={cn(
                "px-2.5 py-1 rounded-lg font-semibold transition-colors shrink-0",
                activeTab === "all"
                  ? "bg-[#00B660] text-white shadow-xs"
                  : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
              )}
            >
              All {totalMatches > 0 && `(${totalMatches})`}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("news")}
              className={cn(
                "px-2.5 py-1 rounded-lg font-semibold transition-colors flex items-center gap-1 shrink-0",
                activeTab === "news"
                  ? "bg-emerald-700 text-white shadow-xs"
                  : "text-gray-600 hover:bg-gray-100 hover:text-gray-900",
                counts.news > 0 && activeTab !== "news" && "text-emerald-700 font-bold bg-emerald-50"
              )}
            >
              <Newspaper className="h-3 w-3" />
              News {counts.news > 0 && `(${counts.news})`}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("jobs")}
              className={cn(
                "px-2.5 py-1 rounded-lg font-semibold transition-colors flex items-center gap-1 shrink-0",
                activeTab === "jobs"
                  ? "bg-[#00B660] text-white shadow-xs"
                  : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
              )}
            >
              <Briefcase className="h-3 w-3" />
              Jobs {counts.jobs > 0 && `(${counts.jobs})`}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("tenders")}
              className={cn(
                "px-2.5 py-1 rounded-lg font-semibold transition-colors flex items-center gap-1 shrink-0",
                activeTab === "tenders"
                  ? "bg-[#00B660] text-white shadow-xs"
                  : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
              )}
            >
              <FileText className="h-3 w-3" />
              Tenders {counts.tenders > 0 && `(${counts.tenders})`}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("talent")}
              className={cn(
                "px-2.5 py-1 rounded-lg font-semibold transition-colors flex items-center gap-1 shrink-0",
                activeTab === "talent"
                  ? "bg-[#00B660] text-white shadow-xs"
                  : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
              )}
            >
              <Users className="h-3 w-3" />
              Talent {counts.talent > 0 && `(${counts.talent})`}
            </button>
          </div>

          {/* Results Scroll Area */}
          <div className="overflow-y-auto p-3 space-y-4 max-h-[60vh]">
            {loading && (
              <div className="py-8 flex flex-col items-center justify-center gap-2 text-gray-400">
                <Loader2 className="h-6 w-6 animate-spin text-[#00B660]" />
                <p className="text-xs">Searching news, jobs, tenders & talent...</p>
              </div>
            )}

            {!loading && totalMatches === 0 && (
              <div className="py-8 text-center space-y-2">
                <p className="text-xs font-semibold text-gray-700">
                  No direct matches for &quot;{debouncedQuery}&quot;
                </p>
                <p className="text-[11px] text-gray-400">
                  Try checking the spelling or browse by category:
                </p>
                <div className="flex items-center justify-center gap-2 pt-2 flex-wrap">
                  <Link
                    href={`/news?search=${encodeURIComponent(debouncedQuery)}`}
                    onClick={() => {
                      setIsOpen(false);
                      if (onNavigate) onNavigate();
                    }}
                    className="text-xs font-semibold px-3 py-1.5 bg-emerald-50 text-emerald-700 rounded-lg hover:bg-emerald-100 transition-colors"
                  >
                    Check News
                  </Link>
                  <Link
                    href={`/jobs?search=${encodeURIComponent(debouncedQuery)}`}
                    onClick={() => {
                      setIsOpen(false);
                      if (onNavigate) onNavigate();
                    }}
                    className="text-xs font-semibold px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
                  >
                    Check Jobs
                  </Link>
                </div>
              </div>
            )}

            {/* NEWS SECTION - PROMINENT DISPLAY */}
            {!loading && (activeTab === "all" || activeTab === "news") && newsResults.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between px-2 py-1 text-xs font-bold text-gray-500 uppercase tracking-wider bg-emerald-50/60 rounded-lg">
                  <span className="flex items-center gap-1.5 text-emerald-800">
                    <Newspaper className="h-3.5 w-3.5 text-emerald-600" />
                    News &amp; Sustainability Updates ({counts.news})
                  </span>
                  <Link
                    href={`/news?search=${encodeURIComponent(debouncedQuery)}`}
                    onClick={() => {
                      setIsOpen(false);
                      if (onNavigate) onNavigate();
                    }}
                    className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-900 hover:underline flex items-center gap-0.5"
                  >
                    View all ({counts.news}) →
                  </Link>
                </div>

                <div className="space-y-1">
                  {newsResults.map((item) => (
                    <Link
                      key={item.id}
                      href={item.url}
                      onClick={() => {
                        setIsOpen(false);
                        setHeaderSearch(item.title);
                        if (onNavigate) onNavigate();
                      }}
                      className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-emerald-50/70 transition-colors group cursor-pointer border border-transparent hover:border-emerald-100"
                    >
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.title}
                          className="w-12 h-12 rounded-lg object-cover flex-shrink-0 bg-gray-100 border border-gray-100"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
                          <Newspaper className="h-5 w-5" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 mb-1">
                          {item.tag && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 shrink-0">
                              {item.tag}
                            </span>
                          )}
                          {item.date && (
                            <span className="text-[10px] text-gray-400 font-medium">
                              {item.date}
                            </span>
                          )}
                        </div>
                        <p className="text-xs font-bold text-gray-900 group-hover:text-emerald-700 transition-colors line-clamp-1 leading-snug">
                          {item.title}
                        </p>
                        {item.subtitle && (
                          <p className="text-[11px] text-gray-500 line-clamp-1 mt-0.5">
                            Source: {item.subtitle}
                          </p>
                        )}
                      </div>
                      <ArrowRight className="h-4 w-4 text-gray-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all shrink-0 mt-1" />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* JOBS SECTION */}
            {!loading && (activeTab === "all" || activeTab === "jobs") && jobsResults.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between px-2 py-1 text-xs font-bold text-gray-500 uppercase tracking-wider bg-gray-50 rounded-lg">
                  <span className="flex items-center gap-1.5 text-gray-700">
                    <Briefcase className="h-3.5 w-3.5 text-[#00B660]" />
                    Jobs ({counts.jobs})
                  </span>
                  <Link
                    href={`/jobs?search=${encodeURIComponent(debouncedQuery)}`}
                    onClick={() => {
                      setIsOpen(false);
                      if (onNavigate) onNavigate();
                    }}
                    className="text-[11px] font-semibold text-[#00B660] hover:underline"
                  >
                    View all ({counts.jobs}) →
                  </Link>
                </div>

                <div className="space-y-1">
                  {jobsResults.map((item) => (
                    <Link
                      key={item.id}
                      href={item.url}
                      onClick={() => {
                        setIsOpen(false);
                        setHeaderSearch(item.title);
                        if (onNavigate) onNavigate();
                      }}
                      className="flex items-center justify-between p-2.5 rounded-xl hover:bg-gray-50 transition-colors group cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-green-50 text-[#00B660] flex items-center justify-center shrink-0">
                          <Briefcase className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-gray-900 group-hover:text-[#00B660] transition-colors truncate">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-gray-500 truncate">
                            {item.subtitle} {item.tag && `• ${item.tag}`}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-gray-300 group-hover:text-[#00B660] transition-colors shrink-0 ml-2" />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* TENDERS SECTION */}
            {!loading && (activeTab === "all" || activeTab === "tenders") && tendersResults.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between px-2 py-1 text-xs font-bold text-gray-500 uppercase tracking-wider bg-gray-50 rounded-lg">
                  <span className="flex items-center gap-1.5 text-gray-700">
                    <FileText className="h-3.5 w-3.5 text-blue-600" />
                    Tenders ({counts.tenders})
                  </span>
                  <Link
                    href={`/tenders?search=${encodeURIComponent(debouncedQuery)}`}
                    onClick={() => {
                      setIsOpen(false);
                      if (onNavigate) onNavigate();
                    }}
                    className="text-[11px] font-semibold text-[#00B660] hover:underline"
                  >
                    View all ({counts.tenders}) →
                  </Link>
                </div>

                <div className="space-y-1">
                  {tendersResults.map((item) => (
                    <Link
                      key={item.id}
                      href={item.url}
                      onClick={() => {
                        setIsOpen(false);
                        setHeaderSearch(item.title);
                        if (onNavigate) onNavigate();
                      }}
                      className="flex items-center justify-between p-2.5 rounded-xl hover:bg-gray-50 transition-colors group cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                          <FileText className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-gray-900 group-hover:text-blue-600 transition-colors truncate">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-gray-500 truncate">
                            {item.subtitle}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-gray-300 group-hover:text-blue-600 transition-colors shrink-0 ml-2" />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* TALENT SECTION */}
            {!loading && (activeTab === "all" || activeTab === "talent") && talentResults.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center justify-between px-2 py-1 text-xs font-bold text-gray-500 uppercase tracking-wider bg-gray-50 rounded-lg">
                  <span className="flex items-center gap-1.5 text-gray-700">
                    <Users className="h-3.5 w-3.5 text-purple-600" />
                    Talent &amp; Professionals ({counts.talent})
                  </span>
                  <Link
                    href={`/professionals?search=${encodeURIComponent(debouncedQuery)}`}
                    onClick={() => {
                      setIsOpen(false);
                      if (onNavigate) onNavigate();
                    }}
                    className="text-[11px] font-semibold text-[#00B660] hover:underline"
                  >
                    View all ({counts.talent}) →
                  </Link>
                </div>

                <div className="space-y-1">
                  {talentResults.map((item) => (
                    <Link
                      key={item.id}
                      href={item.url}
                      onClick={() => {
                        setIsOpen(false);
                        setHeaderSearch(item.title);
                        if (onNavigate) onNavigate();
                      }}
                      className="flex items-center justify-between p-2.5 rounded-xl hover:bg-gray-50 transition-colors group cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-full bg-purple-50 text-purple-600 flex items-center justify-center shrink-0 overflow-hidden font-bold text-xs">
                          {item.image ? (
                            <img src={item.image} alt={item.title} className="w-full h-full object-cover" />
                          ) : (
                            item.title.charAt(0).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-gray-900 group-hover:text-purple-600 transition-colors truncate">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-gray-500 truncate">
                            {item.subtitle}
                          </p>
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-gray-300 group-hover:text-purple-600 transition-colors shrink-0 ml-2" />
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Quick links footer */}
          <div className="p-2.5 bg-gray-50/90 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-gray-500 text-[11px] font-medium">Browse in:</span>
            <div className="flex items-center gap-1.5 flex-wrap">
              <Link
                href={`/news?search=${encodeURIComponent(debouncedQuery)}`}
                onClick={() => {
                  setIsOpen(false);
                  if (onNavigate) onNavigate();
                }}
                className="px-2.5 py-1 bg-white hover:bg-emerald-50 hover:text-emerald-800 border border-gray-200 hover:border-emerald-200 rounded-lg text-[11px] font-semibold text-gray-700 transition-colors flex items-center gap-1 shadow-2xs"
              >
                <Newspaper className="h-3 w-3 text-emerald-600" /> News ({counts.news})
              </Link>
              <Link
                href={`/jobs?search=${encodeURIComponent(debouncedQuery)}`}
                onClick={() => {
                  setIsOpen(false);
                  if (onNavigate) onNavigate();
                }}
                className="px-2.5 py-1 bg-white hover:bg-emerald-50 hover:text-emerald-800 border border-gray-200 hover:border-emerald-200 rounded-lg text-[11px] font-semibold text-gray-700 transition-colors flex items-center gap-1 shadow-2xs"
              >
                <Briefcase className="h-3 w-3 text-emerald-600" /> Jobs ({counts.jobs})
              </Link>
              <Link
                href={`/tenders?search=${encodeURIComponent(debouncedQuery)}`}
                onClick={() => {
                  setIsOpen(false);
                  if (onNavigate) onNavigate();
                }}
                className="px-2.5 py-1 bg-white hover:bg-emerald-50 hover:text-emerald-800 border border-gray-200 hover:border-emerald-200 rounded-lg text-[11px] font-semibold text-gray-700 transition-colors flex items-center gap-1 shadow-2xs"
              >
                <FileText className="h-3 w-3 text-blue-600" /> Tenders ({counts.tenders})
              </Link>
              <Link
                href={`/professionals?search=${encodeURIComponent(debouncedQuery)}`}
                onClick={() => {
                  setIsOpen(false);
                  if (onNavigate) onNavigate();
                }}
                className="px-2.5 py-1 bg-white hover:bg-emerald-50 hover:text-emerald-800 border border-gray-200 hover:border-emerald-200 rounded-lg text-[11px] font-semibold text-gray-700 transition-colors flex items-center gap-1 shadow-2xs"
              >
                <Users className="h-3 w-3 text-purple-600" /> Talent ({counts.talent})
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function Header() {
  const pathname = usePathname();
  const { user } = useUser();
  const { role, isOrganisation, isAdmin, canPostJobs, badgeText, badgeColor } = useUserRole();
  const userAvatar = PlaceHolderImages.find(img => img.id === 'user-avatar');

  const [localUser, setLocalUser] = useState<any>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const localUserStr = localStorage.getItem('user');
    if (localUserStr) {
      try {
        setLocalUser(JSON.parse(localUserStr));
      } catch (e) {
        console.error("Error parsing local user:", e);
      }
    }
  }, []);

  const userAvatarPic = user?.picture || localUser?.avatar || localUser?.picture || null;
  const userName = user?.name || localUser?.name || user?.nickname || localUser?.email || user?.email || "";
  const userInitial = (userName.trim()[0] || "U").toUpperCase();

  return (
    <header className="sticky top-0 z-50 flex h-20 items-center justify-between gap-3 bg-white px-4 sm:px-6 md:px-12 shadow-sm border-none">
      <div className="flex items-center gap-3">
        {/* Mobile Navigation Drawer */}
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="lg:hidden text-gray-700 hover:text-[#00B660] -ml-1">
              <Menu className="h-6 w-6" />
              <span className="sr-only">Toggle navigation menu</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[280px] sm:w-[320px] p-6 flex flex-col justify-between">
            <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
            <SheetDescription className="sr-only">Mobile navigation links and account settings</SheetDescription>
            <div className="flex flex-col gap-6">
              <Link href="/" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2">
                <img src="/Enviro Logo Green option ( Horizontal ) (1).svg" alt="EnviroJunction Logo" className="h-[1.5rem] w-auto" />
              </Link>
              <div className="w-full">
                <HeaderSearch onNavigate={() => setMobileMenuOpen(false)} />
              </div>
              <nav className="flex flex-col gap-1.5">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      href={item.href}
                      key={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-colors text-sm font-medium",
                        isActive
                          ? "bg-[#E8F5E9] text-[#00B660] font-semibold"
                          : "text-[#666666] hover:bg-gray-50 hover:text-[#00B660]"
                      )}
                    >
                      <Icon className={cn("h-5 w-5", isActive ? "text-[#00B660]" : "text-gray-400")} />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <div className="pt-6 border-t border-gray-100 flex flex-col gap-2">
              <Link
                href="/profile"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-[#00B660]"
              >
                <Avatar className="h-8 w-8">
                  {userAvatarPic && (
                    <AvatarImage
                      src={userAvatarPic}
                      alt={userName || "User avatar"}
                      referrerPolicy="no-referrer"
                    />
                  )}
                  <AvatarFallback className="bg-[#E8F5E9] text-[#00B660] font-bold text-sm">
                    {userInitial}
                  </AvatarFallback>
                </Avatar>
                <span className="truncate">{userName || "Profile"}</span>
              </Link>
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 text-left w-full cursor-pointer"
              >
                Log out
              </button>
            </div>
          </SheetContent>
        </Sheet>

        <Link href="/" className="flex items-center gap-2 mr-2 sm:mr-4 md:mr-8">
          <img src="/Enviro Logo Green option ( Horizontal ) (1).svg" alt="EnviroJunction Logo" className="h-[1.5rem] w-auto max-w-[150px] sm:max-w-none" />
        </Link>
      </div>

      <nav className="hidden lg:flex items-center gap-8 text-sm font-medium">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;
          return (
            <Link
              href={item.href}
              key={item.href}
              className={cn(
                "flex items-center gap-2 px-1 py-2 transition-colors relative",
                isActive
                  ? "text-[#00B660] font-semibold"
                  : "text-[#666666] hover:text-[#00B660]"
              )}
            >
              <Icon className={cn("h-4 w-4", isActive ? "text-[#00B660]" : "text-gray-400")} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="flex items-center gap-3 sm:gap-6 ml-auto justify-end w-full max-w-xs sm:max-w-sm md:max-w-md">
        <Suspense fallback={
          <div className="relative flex-1 hidden sm:block">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              type="search"
              placeholder={getSearchPlaceholder(pathname)}
              className="w-full rounded-xl bg-gray-50 border-gray-100 pl-10 pr-4 h-11 text-sm"
              readOnly
            />
          </div>
        }>
          <div className="flex-1 hidden sm:block">
            <HeaderSearch />
          </div>
        </Suspense>

        {/* Privileged Action for Admin only */}
        {isAdmin && (
          <Link href="/jobs" className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-semibold shadow-sm transition-all whitespace-nowrap">
            <PlusCircle className="h-4 w-4" />
            <span>Post a Job</span>
          </Link>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-11 w-11 rounded-full p-0 overflow-hidden ring-offset-2 hover:ring-2 hover:ring-[#00B660] transition-all">
              <Avatar className="h-11 w-11">
                {userAvatarPic && (
                  <AvatarImage
                    src={userAvatarPic}
                    alt={userName || "User avatar"}
                    referrerPolicy="no-referrer"
                  />
                )}
                <AvatarFallback className="bg-[#E8F5E9] text-[#00B660] font-bold text-lg">
                  {userInitial}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-60 mt-2 rounded-xl shadow-lg border-gray-100 p-2">
            <DropdownMenuLabel className="font-bold text-gray-900 pb-1">
              <div className="flex flex-col gap-1">
                <span className="truncate">{user?.name || localUser?.name || "My Account"}</span>
                {isAdmin && (
                  <span
                    className="inline-flex items-center gap-1 w-fit px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider text-white bg-purple-600"
                  >
                    <ShieldCheck className="h-3 w-3" />
                    Admin
                  </span>
                )}
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild className="cursor-pointer focus:bg-green-50 focus:text-green-700">
              <Link href="/profile" className="flex w-full items-center">
                Profile
              </Link>
            </DropdownMenuItem>
            {isAdmin && (
              <>
                <DropdownMenuItem asChild className="cursor-pointer focus:bg-green-50 focus:text-green-700">
                  <Link href="/jobs" className="flex w-full items-center">Post a Job</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="cursor-pointer focus:bg-green-50 focus:text-green-700">
                  <Link href="/tenders" className="flex w-full items-center">Publish Tender</Link>
                </DropdownMenuItem>
              </>
            )}
            {isAdmin && (
              <DropdownMenuItem className="cursor-pointer text-purple-700 font-semibold focus:bg-purple-50 focus:text-purple-800">
                <ShieldCheck className="h-4 w-4 mr-1.5" />
                Admin Controls
              </DropdownMenuItem>
            )}
            <DropdownMenuItem className="cursor-pointer focus:bg-green-50 focus:text-green-700">Settings</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="cursor-pointer text-red-600 focus:bg-red-50 focus:text-red-700 font-medium">
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
