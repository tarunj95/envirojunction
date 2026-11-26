"use client";

import React, { use, useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { Job } from "@/lib/types";
import api from "@/utils/api";
import { getJobEnvironmentalTags } from "@/utils/environmentalTags";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { 
  ArrowLeft, 
  MapPin, 
  Briefcase, 
  Calendar, 
  IndianRupee, 
  GraduationCap, 
  Award,
  Globe,
  Phone,
  Mail,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Facebook,
  Twitter,
  Instagram,
  Youtube,
  ExternalLink,
  CheckCircle2,
  Lock,
  Building,
  Share2,
  Printer,
  Flag,
  Copy,
  Check,
  Linkedin,
  MessageCircle
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { shareToSocial, getShareableUrl } from "@/utils/share";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default function JobDetailPage({ params }: PageProps) {
  const router = useRouter();
  const { id } = use(params);
  const { toast } = useToast();
  
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [allRelated, setAllRelated] = useState<Job[]>([]);
  const [relatedIndex, setRelatedIndex] = useState(0);

  // More Action states
  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false);
  const [isReportDialogOpen, setIsReportDialogOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [reportReason, setReportReason] = useState("scam");
  const [reportDetails, setReportDetails] = useState("");
  const [isSubmittingReport, setIsSubmittingReport] = useState(false);

  // Bookmark / Saved job state
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [isBookmarkLoading, setIsBookmarkLoading] = useState(false);

  // Load saved state from localStorage and synchronize with user backend profile
  useEffect(() => {
    if (!id) return;

    // 1. Immediate local check from localStorage
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("saved_jobs");
        if (saved) {
          const list: string[] = JSON.parse(saved);
          setIsBookmarked(list.includes(String(id)));
        }
      } catch (_) {}
    }

    // 2. Sync with backend if user is authenticated
    api
      .get("/users/saved-jobs")
      .then((res) => {
        const backendSavedIds: string[] = res.data?.savedJobs || [];
        const isSaved = backendSavedIds.some((sId) => String(sId) === String(id));
        setIsBookmarked(isSaved);

        if (typeof window !== "undefined") {
          try {
            const localSaved = localStorage.getItem("saved_jobs");
            const localList: string[] = localSaved ? JSON.parse(localSaved) : [];
            const merged = Array.from(new Set([...localList, ...backendSavedIds]));
            localStorage.setItem("saved_jobs", JSON.stringify(merged));
          } catch (_) {}
        }
      })
      .catch(() => {
        // Fallback to localStorage for guest / unauthenticated users
      });
  }, [id]);

  const handleToggleBookmark = async () => {
    if (!id || isBookmarkLoading) return;
    setIsBookmarkLoading(true);

    const nextState = !isBookmarked;
    setIsBookmarked(nextState);

    // Optimistically update localStorage
    if (typeof window !== "undefined") {
      try {
        const saved = localStorage.getItem("saved_jobs");
        let list: string[] = saved ? JSON.parse(saved) : [];
        if (nextState) {
          if (!list.includes(String(id))) list.push(String(id));
        } else {
          list = list.filter((item) => String(item) !== String(id));
        }
        localStorage.setItem("saved_jobs", JSON.stringify(list));
      } catch (_) {}
    }

    let isProfileSynced = false;
    try {
      const res = nextState
        ? await api.post(`/jobs/${id}/save`)
        : await api.delete(`/jobs/${id}/save`);

      if (res.data?.savedJobs) {
        isProfileSynced = true;
        if (typeof window !== "undefined") {
          try {
            localStorage.setItem("saved_jobs", JSON.stringify(res.data.savedJobs));
          } catch (_) {}
        }
      }
    } catch (err: any) {
      const status = err?.response?.status;
      if (status === 401) {
        // Unauthenticated - remains in local bookmarks
        isProfileSynced = false;
      }
    } finally {
      setIsBookmarkLoading(false);
    }

    toast({
      title: nextState ? "Job Bookmarked!" : "Bookmark Removed",
      description: nextState 
        ? isProfileSynced
          ? `"${job?.title || "Job"}" has been saved to your profile.` 
          : `"${job?.title || "Job"}" has been saved to your bookmarks.`
        : `"${job?.title || "Job"}" was removed from your bookmarks.`,
    });
  };

  const getJobUrl = () => {
    return getShareableUrl(undefined, job?.id ? `/jobs/${job.id}` : undefined);
  };

  const handleCopyLink = () => {
    const url = getJobUrl();
    if (!url) return;
    navigator.clipboard.writeText(url).then(() => {
      setIsCopied(true);
      toast({
        title: "Link Copied!",
        description: "Job posting link copied to clipboard.",
      });
      setTimeout(() => setIsCopied(false), 2500);
    }).catch(() => {
      toast({
        title: "Copy Failed",
        description: "Please copy the link from your browser's address bar.",
        variant: "destructive",
      });
    });
  };

  const shareToPlatform = (platform: "linkedin" | "twitter" | "facebook" | "whatsapp" | "email" | "pinterest") => {
    const url = getJobUrl();
    const title = job ? `${job.title} at ${job.company}` : "Environmental Job Opportunity";
    const text = `Check out this opportunity: ${title} on EnviroJunction`;

    toast({
      title: `Sharing on ${platform === 'twitter' ? 'Twitter / X' : platform.charAt(0).toUpperCase() + platform.slice(1)}`,
      description: "Opening share window...",
    });

    shareToSocial(platform, {
      url,
      path: job?.id ? `/jobs/${job.id}` : undefined,
      title: job?.title || "Environmental Job Opportunity",
      company: job?.company || "",
      text,
    });
  };

  const handleNativeShare = async () => {
    const url = getJobUrl();
    const title = job ? `${job.title} at ${job.company}` : "Environmental Job";
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title,
          text: `Check out this job opportunity: ${title}`,
          url,
        });
        toast({
          title: "Shared Successfully!",
          description: "Thank you for sharing this opportunity.",
        });
        setIsShareDialogOpen(false);
      } catch (err: any) {
        if (err.name !== "AbortError") {
          handleCopyLink();
        }
      }
    } else {
      handleCopyLink();
    }
  };

  const handleSubmitReport = async () => {
    if (isSubmittingReport || !id) return;
    setIsSubmittingReport(true);
    try {
      await api.post(`/jobs/${id}/report`, {
        reason: reportReason,
        details: reportDetails.trim(),
        jobTitle: job?.title,
        jobCompany: job?.company,
        jobLocation: job?.location,
      });

      toast({
        title: "Report Submitted",
        description: "Thank you for letting us know. Our moderation team will review this posting.",
      });
      setIsReportDialogOpen(false);
      setReportDetails("");
      setReportReason("scam");
    } catch (err: any) {
      console.error("[Report Job Error]", err);
      toast({
        title: "Submission Error",
        description: err?.response?.data?.message || "Failed to submit report. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmittingReport(false);
    }
  };

  // Safely open Dialogs and actions from DropdownMenu without focus/aria-hidden conflicts
  const openShareDialog = () => {
    if (typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setTimeout(() => {
      setIsShareDialogOpen(true);
    }, 50);
  };

  const openReportDialog = () => {
    if (typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setTimeout(() => {
      setIsReportDialogOpen(true);
    }, 50);
  };

  const handlePrint = () => {
    if (typeof document !== "undefined" && document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setTimeout(() => {
      if (typeof window !== "undefined") {
        window.print();
      }
    }, 150);
  };

  // Ensure document body pointer events are never locked when dialogs are closed
  useEffect(() => {
    if (!isShareDialogOpen && !isReportDialogOpen) {
      if (typeof document !== "undefined") {
        document.body.style.pointerEvents = "";
      }
    }
  }, [isShareDialogOpen, isReportDialogOpen]);

  // Requirement: Always open detailed job page from top
  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  }, [id]);

  useEffect(() => {
    const fetchJob = async () => {
      setLoading(true);
      try {
        // 1. Try fetching specific job directly by ID
        let foundJob: Job | null = null;
        try {
          const directRes = await api.get(`/jobs/${id}`);
          if (directRes.data && directRes.data._id) {
            const raw = directRes.data;
            const tags = getJobEnvironmentalTags({
              title: raw.title,
              description: raw.description,
              organisation: raw.organisation,
              requirements: raw.requirements,
              responsibilities: raw.responsibilities,
              job_type: raw.job_type,
            });
            foundJob = {
              id: raw._id,
              title: raw.title || "Untitled Job",
              company: raw.organisation || "Unknown Organization",
              location: raw.location || "Location not specified",
              type: raw.job_type || "Full-time",
              postedDate: raw.date_posted || "",
              description: raw.description || "",
              logoUrl: "",
              logoHint: raw.organisation ? raw.organisation.charAt(0) : "J",
              tags,
              responsibilities: raw.responsibilities || "",
              requirements: raw.requirements || "",
              sourceUrl: raw.source_url || raw.url || "",
              deadline: raw.deadline || "",
            };
            setJob(foundJob);
          }
        } catch (directErr) {
          console.warn("Direct job fetch failed, checking list:", directErr);
        }

        // 2. Fetch list for related jobs and fallback
        const response = await api.get('/jobs', {
          params: { page: 1, limit: 20 },
        });
        const result = response.data;
        if (result.data) {
          const mappedJobs = result.data.map((j: any) => {
            const tags = getJobEnvironmentalTags({
              title: j.title,
              description: j.description,
              organisation: j.organisation,
              requirements: j.requirements,
              responsibilities: j.responsibilities,
              job_type: j.job_type,
            });
            return {
              id: j._id,
              title: j.title || "Untitled Job",
              company: j.organisation || "Unknown Organization",
              location: j.location || "Location not specified",
              type: j.job_type || "Full-time",
              postedDate: j.date_posted || "",
              description: j.description || "",
              logoUrl: "",
              logoHint: j.organisation ? j.organisation.charAt(0) : "J",
              tags,
              responsibilities: j.responsibilities || "",
              requirements: j.requirements || "",
              sourceUrl: j.source_url || j.url || "",
              deadline: j.deadline || "",
            };
          });

          if (!foundJob) {
            const fallbackFound = mappedJobs.find((j: Job) => j.id === id);
            if (fallbackFound) setJob(fallbackFound);
          }
          setAllRelated(mappedJobs.filter((j: Job) => j.id !== id));
        }
      } catch (error) {
        console.error("Failed to fetch jobs:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchJob();
  }, [id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 bg-white border border-gray-100 rounded-3xl shadow-sm">
        <p className="text-gray-500 mb-6">Loading job details...</p>
      </div>
    );
  }

  const handleBack = () => {
    if (typeof window !== 'undefined') {
      const fromPage = new URLSearchParams(window.location.search).get("fromPage");
      if (window.history.length > 1) {
        router.back();
      } else if (fromPage) {
        router.push(`/jobs?page=${fromPage}`);
      } else {
        const savedPage = sessionStorage.getItem("jobs_currentPage");
        router.push(savedPage && savedPage !== "1" ? `/jobs?page=${savedPage}` : '/jobs');
      }
    } else {
      router.back();
    }
  };

  const getBackToJobsHref = () => {
    if (typeof window !== 'undefined') {
      const fromPage = new URLSearchParams(window.location.search).get("fromPage");
      if (fromPage) return `/jobs?page=${fromPage}`;
      const savedPage = sessionStorage.getItem("jobs_currentPage");
      if (savedPage && savedPage !== "1") return `/jobs?page=${savedPage}`;
    }
    return "/jobs";
  };

  // If job is not found, display a friendly message
  if (!job) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center p-8 bg-white border border-gray-100 rounded-3xl shadow-sm">
        <h2 className="text-2xl font-semibold text-gray-900 mb-2">Job Not Found</h2>
        <p className="text-gray-500 mb-6 max-w-md">
          We couldn't find the job posting you're looking for. It may have been removed or expired.
        </p>
        <Link href={getBackToJobsHref()}>
          <Button className="bg-[#315D40] hover:bg-[#254A32] text-white">
            Back to Job Directory
          </Button>
        </Link>
      </div>
    );
  }

  // Generate dynamic fields to match mockup
  const website = `https://${job.company.toLowerCase().replace(/\s+/g, "")}.com`;
  const phone = "(406) 555-0120";
  const email = `career@${job.company.toLowerCase().replace(/\s+/g, "")}.com`;
  
  // Calculate dynamic expire date (from deadline or 30 days from posted date)
  const posted = job.postedDate ? new Date(job.postedDate) : new Date();
  let expireDate: Date;
  if (job.deadline && !isNaN(new Date(job.deadline).getTime())) {
    expireDate = new Date(job.deadline);
  } else {
    expireDate = new Date(posted.getTime() + 30 * 24 * 60 * 60 * 1000);
  }

  const now = new Date();
  const diffTime = expireDate.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  const formattedExpire = expireDate.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric"
  });
  const formattedPosted = posted.toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric"
  });

  const remainingDaysText = diffDays > 1 
    ? `in ${diffDays} days` 
    : diffDays === 1 
      ? "in 1 day" 
      : diffDays === 0 
        ? "today" 
        : "Expired";

  const salary = job.type === "Full-Time" ? "₹50,000 - ₹80,000 / month" : "₹15,000 - ₹25,000 / month";
  const experience = "10-15 Years";
  const education = "Graduation";

  // Detailed Description Template
  const descriptionText = job.description || "Looking for a talented team member.";

  // Responsibilities Template
  let responsibilitiesList: string[] = [];
  if (job.responsibilities) {
    responsibilitiesList = job.responsibilities.split(';').map(s => s.trim()).filter(s => s.length > 0);
  } else {
    responsibilitiesList = [
      "Quisque semper gravida est ac consectetur.",
      "Curabitur blandit lorem velit, vitae pretium leo placerat eget.",
      "Morbi mattis in ipsum ac tempus."
    ];
  }
  
  let requirementsList: string[] = [];
  if (job.requirements) {
    requirementsList = job.requirements.split(';').map(s => s.trim()).filter(s => s.length > 0);
  }

  const displayedRelated = allRelated.slice(relatedIndex, relatedIndex + 3);

  const nextRelated = () => {
    if (relatedIndex + 3 < allRelated.length) {
      setRelatedIndex(prev => prev + 3);
    }
  };

  const prevRelated = () => {
    if (relatedIndex > 0) {
      setRelatedIndex(prev => prev - 3);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header / Breadcrumbs */}
      <div className="bg-white border border-gray-200/60 rounded-xl p-4 flex justify-between items-center shadow-sm print:hidden">
        <button 
          onClick={handleBack} 
          className="flex items-center gap-2 text-gray-700 hover:text-gray-900 font-semibold transition-colors"
        >
          <ArrowLeft className="h-5 w-5 text-gray-700" />
          <span>Job Details</span>
        </button>
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="flex items-center gap-2 hover:bg-gray-50 border-gray-200 text-gray-700 font-medium">
              <span>More Action</span>
              <ChevronRight className="h-4 w-4 rotate-90" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48 bg-white border border-gray-100 rounded-xl shadow-md p-1">
            <DropdownMenuItem 
              onSelect={openShareDialog}
              className="cursor-pointer font-medium text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 rounded-lg py-2 px-3 flex items-center gap-2.5"
            >
              <Share2 className="h-4 w-4 text-emerald-700" />
              <span>Share Job</span>
            </DropdownMenuItem>
            <DropdownMenuItem 
              onSelect={openReportDialog}
              className="cursor-pointer font-medium text-gray-700 hover:bg-rose-50 hover:text-rose-700 rounded-lg py-2 px-3 flex items-center gap-2.5"
            >
              <Flag className="h-4 w-4 text-rose-600" />
              <span>Report Abuse</span>
            </DropdownMenuItem>
            <DropdownMenuItem 
              onSelect={handlePrint}
              className="cursor-pointer font-medium text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 rounded-lg py-2 px-3 flex items-center gap-2.5"
            >
              <Printer className="h-4 w-4 text-gray-600" />
              <span>Print Details</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Main Job Info Card */}
      <div className="bg-white border border-gray-200/60 rounded-2xl p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
        {/* Left: Info */}
        <div className="flex flex-col md:flex-row items-start md:items-center gap-5">
          {/* Logo container */}
          <div className="flex-shrink-0 h-16 w-16 rounded-full bg-gradient-to-tr from-pink-500 via-purple-500 to-indigo-500 flex items-center justify-center text-white shadow-md relative overflow-hidden">
            {job.logoUrl ? (
              <Image 
                src={job.logoUrl} 
                alt={job.company} 
                fill 
                className="object-contain p-2" 
                onError={(e) => {
                  // Fallback to letters
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            ) : (
              <span className="text-2xl font-bold uppercase">{job.company.substring(0, 2)}</span>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-xl md:text-2xl font-semibold text-gray-900">{job.title}</h1>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-50 text-rose-500 border border-rose-100">
                  Featured
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sky-50 text-sky-600 border border-sky-100">
                  {job.type}
                </span>
              </div>
            </div>

            {/* Links row */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-gray-500">
              <a href={website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 hover:text-emerald-700 transition-colors">
                <Globe className="h-4 w-4 text-gray-400" />
                <span>{website}</span>
              </a>
              <span className="flex items-center gap-1.5">
                <Phone className="h-4 w-4 text-gray-400" />
                <span>{phone}</span>
              </span>
              <a href={`mailto:${email}`} className="flex items-center gap-1.5 hover:text-emerald-700 transition-colors">
                <Mail className="h-4 w-4 text-gray-400" />
                <span>{email}</span>
              </a>
            </div>

            {/* Relevant Environmental Tags */}
            {job.tags && job.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {job.tags.map((tag) => (
                  <Badge
                    key={tag}
                    variant="outline"
                    className="rounded-full px-2.5 py-0.5 text-xs font-medium border-emerald-200 text-emerald-800 bg-emerald-50"
                  >
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex flex-col items-start md:items-end justify-center gap-2 flex-shrink-0 self-stretch md:self-auto border-t md:border-t-0 pt-4 md:pt-0 border-gray-100">
          <div className="flex items-center gap-3 w-full md:w-auto">
            <Button 
              type="button"
              variant="outline" 
              onClick={handleToggleBookmark}
              disabled={isBookmarkLoading}
              title={isBookmarked ? "Remove from bookmarks" : "Bookmark this job"}
              aria-label={isBookmarked ? "Remove from bookmarks" : "Bookmark this job"}
              className={cn(
                "p-3 border h-11 w-11 rounded-xl transition-all shadow-none cursor-pointer",
                isBookmarked 
                  ? "bg-emerald-50 hover:bg-emerald-100 text-[#315D40] border-emerald-200" 
                  : "bg-gray-50 hover:bg-emerald-50 text-gray-400 hover:text-[#315D40] border-gray-200",
                isBookmarkLoading && "opacity-70 cursor-wait"
              )}
            >
              <Bookmark className={cn("h-5 w-5 transition-transform duration-200", isBookmarked ? "fill-[#315D40] text-[#315D40] scale-105" : "text-gray-400")} />
            </Button>
            {job.sourceUrl ? (
              <a href={job.sourceUrl} target="_blank" rel="noopener noreferrer" className="flex-1 md:flex-none">
                <Button className="w-full bg-[#315D40] hover:bg-[#254A32] text-white px-6 py-2.5 h-11 rounded-xl font-medium flex items-center justify-center gap-2 transition-all">
                  <span>Apply Now</span>
                  <ArrowLeft className="h-4 w-4 rotate-180" />
                </Button>
              </a>
            ) : (
              <Button className="bg-[#315D40] hover:bg-[#254A32] text-white flex-1 md:flex-none px-6 py-2.5 h-11 rounded-xl font-medium flex items-center justify-center gap-2 transition-all">
                <span>Apply Now</span>
                <ArrowLeft className="h-4 w-4 rotate-180" />
              </Button>
            )}
          </div>
          <p className="text-xs text-gray-500 font-medium mt-1">
            Job expires on:{" "}
            <span className={cn("font-semibold", diffDays <= 0 ? "text-gray-500" : "text-[#E05151]")}>
              {formattedExpire}
            </span>
            {diffDays > 0 ? (
              <span className="text-gray-400 font-normal ml-1">({remainingDaysText})</span>
            ) : (
              <span className="text-rose-600 font-medium ml-1">(Expired)</span>
            )}
          </p>
        </div>
      </div>

      {/* Main Two-Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left: Job Description & Responsibilities */}
        <div className="lg:col-span-2 bg-white border border-gray-200/60 rounded-2xl p-6 md:p-8 space-y-8 shadow-sm">
          
          {/* Description */}
          <div className="space-y-4">
            <h2 className="text-lg md:text-xl font-bold text-gray-900">Job Description</h2>
            <p className="text-gray-600 leading-relaxed text-[15px] whitespace-pre-line">
              {descriptionText}
            </p>
          </div>

          {/* Responsibilities */}
          <div className="space-y-4">
            <h2 className="text-lg md:text-xl font-bold text-gray-900">Responsibilities</h2>
            <ul className="list-disc list-outside pl-5 space-y-3 text-gray-600 text-[15px]">
              {responsibilitiesList.map((resp, index) => (
                <li key={index} className="pl-1">
                  {resp}
                </li>
              ))}
            </ul>
          </div>

          {requirementsList.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-lg md:text-xl font-bold text-gray-900">Requirements</h2>
              <ul className="list-disc list-outside pl-5 space-y-3 text-gray-600 text-[15px]">
                {requirementsList.map((req, index) => (
                  <li key={index} className="pl-1">
                    {req}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Share job */}
          <div className="border-t border-gray-100 pt-6 flex flex-wrap items-center gap-4 print:hidden">
            <span className="text-sm font-semibold text-gray-700">Share this job:</span>
            <div className="flex items-center gap-2.5 flex-wrap">
              <button 
                type="button"
                onClick={() => shareToPlatform('linkedin')}
                className="flex items-center gap-2 px-3.5 py-2 border border-gray-200 hover:border-[#0A66C2] hover:bg-[#0A66C2]/5 rounded-lg text-sm text-gray-700 transition-all font-medium cursor-pointer"
                title="Share on LinkedIn"
              >
                <Linkedin className="h-4 w-4 text-[#0A66C2] fill-[#0A66C2]" />
                <span>LinkedIn</span>
              </button>
              <button 
                type="button"
                onClick={() => shareToPlatform('whatsapp')}
                className="flex items-center gap-2 px-3.5 py-2 border border-gray-200 hover:border-[#25D366] hover:bg-[#25D366]/5 rounded-lg text-sm text-gray-700 transition-all font-medium cursor-pointer"
                title="Share on WhatsApp"
              >
                <MessageCircle className="h-4 w-4 text-[#25D366]" />
                <span>WhatsApp</span>
              </button>
              <button 
                type="button"
                onClick={() => shareToPlatform('facebook')}
                className="flex items-center gap-2 px-3.5 py-2 border border-gray-200 hover:border-[#1877F2] hover:bg-[#1877F2]/5 rounded-lg text-sm text-gray-700 transition-all font-medium cursor-pointer"
                title="Share on Facebook"
              >
                <Facebook className="h-4 w-4 text-[#1877F2] fill-[#1877F2]" />
                <span>Facebook</span>
              </button>
              <button 
                type="button"
                onClick={() => shareToPlatform('twitter')}
                className="flex items-center gap-2 px-3.5 py-2 border border-gray-200 hover:border-[#1DA1F2] hover:bg-[#1DA1F2]/5 rounded-lg text-sm text-gray-700 transition-all font-medium cursor-pointer"
                title="Share on Twitter / X"
              >
                <Twitter className="h-4 w-4 text-[#1DA1F2] fill-[#1DA1F2]" />
                <span>Twitter</span>
              </button>
              <button 
                type="button"
                onClick={handleCopyLink}
                className="flex items-center gap-2 px-3.5 py-2 border border-gray-200 hover:border-emerald-600 hover:bg-emerald-50 rounded-lg text-sm text-gray-700 transition-all font-medium cursor-pointer"
                title="Copy Link"
              >
                {isCopied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4 text-gray-500" />}
                <span>{isCopied ? "Copied!" : "Copy Link"}</span>
              </button>
            </div>
          </div>

        </div>

        {/* Right Sidebar: Overview & Company Details */}
        <div className="space-y-6">
          
          {/* Job Overview Card */}
          <div className="bg-white border border-gray-200/60 rounded-2xl p-6 shadow-sm space-y-6">
            <h2 className="text-lg font-bold text-gray-900">Job Overview</h2>
            
            <div className="grid grid-cols-2 md:grid-cols-2 gap-y-5 gap-x-4">
              
              <div className="flex items-start">
                <div className="bg-emerald-50 text-[#315D40] p-2 rounded-xl mr-3 flex-shrink-0">
                  <Calendar className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Job Posted</p>
                  <p className="text-sm font-semibold text-gray-700 mt-0.5">{formattedPosted}</p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="bg-emerald-50 text-[#315D40] p-2 rounded-xl mr-3 flex-shrink-0">
                  <Calendar className="h-5 w-5 text-rose-500" />
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Job Expires On</p>
                  <p className="text-sm font-semibold text-gray-700 mt-0.5">
                    {formattedExpire}
                    {diffDays > 0 ? (
                      <span className="text-xs font-normal text-gray-400 ml-1.5">({remainingDaysText})</span>
                    ) : (
                      <span className="text-xs font-medium text-rose-600 ml-1.5">(Expired)</span>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="bg-emerald-50 text-[#315D40] p-2 rounded-xl mr-3 flex-shrink-0">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Education</p>
                  <p className="text-sm font-semibold text-gray-700 mt-0.5">{education}</p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="bg-emerald-50 text-[#315D40] p-2 rounded-xl mr-3 flex-shrink-0">
                  <IndianRupee className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Salary</p>
                  <p className="text-sm font-semibold text-gray-700 mt-0.5">{salary}</p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="bg-emerald-50 text-[#315D40] p-2 rounded-xl mr-3 flex-shrink-0">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Location</p>
                  <p className="text-sm font-semibold text-gray-700 mt-0.5">{job.location}</p>
                </div>
              </div>

              <div className="flex items-start">
                <div className="bg-emerald-50 text-[#315D40] p-2 rounded-xl mr-3 flex-shrink-0">
                  <Briefcase className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Job Type</p>
                  <p className="text-sm font-semibold text-gray-700 mt-0.5">{job.type}</p>
                </div>
              </div>

              <div className="flex items-start col-span-2">
                <div className="bg-emerald-50 text-[#315D40] p-2 rounded-xl mr-3 flex-shrink-0">
                  <Award className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[10px] uppercase font-bold text-gray-400 tracking-wider">Experience</p>
                  <p className="text-sm font-semibold text-gray-700 mt-0.5">{experience}</p>
                </div>
              </div>

            </div>
          </div>

          {/* Company Details Card */}
          <div className="bg-white border border-gray-200/60 rounded-2xl p-6 shadow-sm space-y-6">
            
            {/* Header: Logo & Subtitle */}
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl bg-gradient-to-tr from-pink-500 via-red-500 to-yellow-500 flex items-center justify-center text-white font-bold text-lg shadow-sm">
                {job.company.substring(0, 2).toUpperCase()}
              </div>
              <div>
                <h3 className="font-bold text-gray-900">{job.company}</h3>
                <p className="text-xs text-gray-400">Social networking service</p>
              </div>
            </div>

            {/* Fields List */}
            <div className="space-y-3.5 border-t border-gray-100 pt-4 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Founded in:</span>
                <span className="font-medium text-gray-700">March 21, 2006</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Organization type:</span>
                <span className="font-medium text-gray-700">Private Company</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Company size:</span>
                <span className="font-medium text-gray-700">
                  {((job as any)?.companySize || (job as any)?.company_size || "120-300 Employees").replace(/Employers/i, "Employees")}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Phone:</span>
                <span className="font-medium text-gray-700">{phone}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Email:</span>
                <span className="font-medium text-gray-700">{email}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Website:</span>
                <a href={website} target="_blank" rel="noopener noreferrer" className="font-medium text-emerald-700 hover:underline flex items-center gap-0.5">
                  <span>{website}</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>

            {/* Social Sharing & Follow row */}
            <div className="space-y-2 border-t border-gray-100 pt-4">
              <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider block">Share on Socials:</span>
              <div className="flex items-center gap-2 flex-wrap">
                <button 
                  type="button"
                  onClick={() => shareToPlatform('facebook')}
                  className="h-9 w-9 bg-gray-50 hover:bg-[#1877F2]/10 text-gray-600 hover:text-[#1877F2] rounded-lg flex items-center justify-center transition-all cursor-pointer border border-gray-200/60 shadow-xs"
                  title="Share on Facebook"
                  aria-label="Share on Facebook"
                >
                  <Facebook className="h-4.5 w-4.5 fill-[#1877F2] text-[#1877F2]" />
                </button>
                <button 
                  type="button"
                  onClick={() => shareToPlatform('twitter')}
                  className="h-9 w-9 bg-gray-50 hover:bg-[#1DA1F2]/10 text-gray-600 hover:text-[#1DA1F2] rounded-lg flex items-center justify-center transition-all cursor-pointer border border-gray-200/60 shadow-xs"
                  title="Share on Twitter / X"
                  aria-label="Share on Twitter / X"
                >
                  <Twitter className="h-4.5 w-4.5 fill-[#1DA1F2] text-[#1DA1F2]" />
                </button>
                <button 
                  type="button"
                  onClick={() => shareToPlatform('linkedin')}
                  className="h-9 w-9 bg-gray-50 hover:bg-[#0A66C2]/10 text-gray-600 hover:text-[#0A66C2] rounded-lg flex items-center justify-center transition-all cursor-pointer border border-gray-200/60 shadow-xs"
                  title="Share on LinkedIn"
                  aria-label="Share on LinkedIn"
                >
                  <Linkedin className="h-4.5 w-4.5 fill-[#0A66C2] text-[#0A66C2]" />
                </button>
                <button 
                  type="button"
                  onClick={() => shareToPlatform('whatsapp')}
                  className="h-9 w-9 bg-gray-50 hover:bg-[#25D366]/10 text-gray-600 hover:text-[#25D366] rounded-lg flex items-center justify-center transition-all cursor-pointer border border-gray-200/60 shadow-xs"
                  title="Share on WhatsApp"
                  aria-label="Share on WhatsApp"
                >
                  <MessageCircle className="h-4.5 w-4.5 text-[#25D366]" />
                </button>
                <button 
                  type="button"
                  onClick={handleCopyLink}
                  className="h-9 w-9 bg-gray-50 hover:bg-emerald-50 text-gray-600 hover:text-emerald-700 rounded-lg flex items-center justify-center transition-all cursor-pointer border border-gray-200/60 shadow-xs"
                  title="Copy Link"
                  aria-label="Copy Link"
                >
                  {isCopied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4 text-gray-500" />}
                </button>
                <a 
                  href="https://www.instagram.com/envirojunction/" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="h-9 w-9 bg-gray-50 hover:bg-rose-50 hover:text-rose-600 text-gray-400 rounded-lg flex items-center justify-center transition-all border border-gray-200/60" 
                  title="EnviroJunction on Instagram"
                >
                  <Instagram className="h-4.5 w-4.5" />
                </a>
                <a 
                  href="https://www.youtube.com/@EnviroJunction" 
                  target="_blank" 
                  rel="noopener noreferrer" 
                  className="h-9 w-9 bg-gray-50 hover:bg-red-50 hover:text-red-600 text-gray-400 rounded-lg flex items-center justify-center transition-all border border-gray-200/60" 
                  title="EnviroJunction on YouTube"
                >
                  <Youtube className="h-4.5 w-4.5 fill-current" />
                </a>
              </div>
            </div>

          </div>

        </div>

      </div>

      {/* Related Jobs Section */}
      <div className="space-y-6 pt-6 print:hidden">
        <div className="flex justify-between items-center">
          <h2 className="text-2xl font-bold text-gray-900">Related Jobs</h2>
          {allRelated.length > 3 && (
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                size="icon" 
                className="h-9 w-9 rounded-lg border-gray-200"
                onClick={prevRelated}
                disabled={relatedIndex === 0}
              >
                <ChevronLeft className="h-5 w-5" />
              </Button>
              <Button 
                variant="outline" 
                size="icon" 
                className="h-9 w-9 rounded-lg border-gray-200"
                onClick={nextRelated}
                disabled={relatedIndex + 3 >= allRelated.length}
              >
                <ChevronRight className="h-5 w-5" />
              </Button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {displayedRelated.map((relJob) => (
            <Link 
              key={relJob.id} 
              href={`/jobs/${relJob.id}`} 
              scroll={true}
              className="block group h-full"
            >
              <Card className="transition-all duration-300 hover:shadow-xl hover:border-emerald-300 border-gray-200/60 rounded-2xl overflow-hidden bg-white flex flex-col justify-between h-full cursor-pointer">
                <CardContent className="p-6 flex flex-col justify-between h-full space-y-6">
                  
                  {/* Top Row: Logo & Featured */}
                  <div className="flex justify-between items-start">
                    <div className="h-11 w-11 rounded-xl bg-gradient-to-tr from-[#315D40] to-emerald-400 flex items-center justify-center text-white font-bold text-base shadow-sm group-hover:scale-105 transition-transform">
                      {relJob.company.substring(0, 2).toUpperCase()}
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-500 border border-rose-100">
                      Featured
                    </span>
                  </div>

                  {/* Info */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-xs text-gray-400">
                      <MapPin className="h-3.5 w-3.5" />
                      <span>{relJob.location}</span>
                    </div>
                    <h3 className="font-semibold text-gray-950 text-base group-hover:text-emerald-700 transition-colors line-clamp-1">
                      {relJob.title}
                    </h3>
                  </div>

                  {/* Footer details */}
                  <div className="border-t border-gray-50 pt-4 flex justify-between items-center text-xs text-gray-500">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-700">{relJob.type}</span>
                      <span>•</span>
                      <span>{relJob.type === "Full-Time" ? "₹50,000 - ₹80,000 / month" : "₹15,000 - ₹25,000 / month"}</span>
                    </div>
                  </div>

                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>

      {/* Share Job Dialog */}
      <Dialog 
        open={isShareDialogOpen} 
        onOpenChange={(open) => {
          setIsShareDialogOpen(open);
          if (!open && typeof document !== "undefined") {
            document.body.style.pointerEvents = "";
          }
        }}
      >
        <DialogContent 
          className="sm:max-w-md bg-white rounded-2xl p-6"
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            if (typeof document !== "undefined") {
              document.body.style.pointerEvents = "";
            }
          }}
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-gray-900 text-lg">
              <Share2 className="h-5 w-5 text-emerald-700" />
              <span>Share Job Opportunity</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-gray-500">
              Share this environmental role with your network or copy the link directly.
            </DialogDescription>
          </DialogHeader>

          {job && (
            <div className="p-3 bg-emerald-50/60 border border-emerald-100 rounded-xl text-xs space-y-0.5 mt-2">
              <p className="font-semibold text-emerald-950 truncate">{job.title}</p>
              <p className="text-emerald-700">{job.company} • {job.location}</p>
            </div>
          )}

          {/* Copy link input */}
          <div className="space-y-2 mt-4">
            <Label className="text-xs font-semibold text-gray-700">Job URL</Label>
            <div className="flex items-center gap-2">
              <Input
                readOnly
                value={typeof window !== "undefined" ? window.location.href : ""}
                className="text-xs h-9 bg-gray-50 text-gray-600 truncate border-gray-200"
              />
              <Button
                type="button"
                size="sm"
                onClick={handleCopyLink}
                className="shrink-0 h-9 bg-[#315D40] hover:bg-[#254A32] text-white flex items-center gap-1.5 px-3 rounded-lg"
              >
                {isCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                <span>{isCopied ? "Copied" : "Copy"}</span>
              </Button>
            </div>
          </div>

          {/* Social share buttons */}
          <div className="space-y-2 mt-4">
            <Label className="text-xs font-semibold text-gray-700">Share via Social Media</Label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => shareToPlatform("linkedin")}
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 border border-gray-200 hover:border-[#0A66C2] hover:bg-[#0A66C2]/5 rounded-xl text-xs font-medium text-gray-700 transition-colors cursor-pointer"
              >
                <Linkedin className="h-4 w-4 text-[#0A66C2] fill-current" />
                <span>LinkedIn</span>
              </button>
              <button
                type="button"
                onClick={() => shareToPlatform("whatsapp")}
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 border border-gray-200 hover:border-[#25D366] hover:bg-[#25D366]/5 rounded-xl text-xs font-medium text-gray-700 transition-colors cursor-pointer"
              >
                <MessageCircle className="h-4 w-4 text-[#25D366]" />
                <span>WhatsApp</span>
              </button>
              <button
                type="button"
                onClick={() => shareToPlatform("twitter")}
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 border border-gray-200 hover:border-[#1DA1F2] hover:bg-[#1DA1F2]/5 rounded-xl text-xs font-medium text-gray-700 transition-colors cursor-pointer"
              >
                <Twitter className="h-4 w-4 text-[#1DA1F2] fill-[#1DA1F2]" />
                <span>Twitter</span>
              </button>
              <button
                type="button"
                onClick={() => shareToPlatform("facebook")}
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 border border-gray-200 hover:border-[#1877F2] hover:bg-[#1877F2]/5 rounded-xl text-xs font-medium text-gray-700 transition-colors cursor-pointer"
              >
                <Facebook className="h-4 w-4 text-[#1877F2] fill-[#1877F2]" />
                <span>Facebook</span>
              </button>
            </div>
          </div>

          <DialogFooter className="mt-4 pt-2 border-t border-gray-100 flex flex-col sm:flex-row gap-2">
            {typeof navigator !== "undefined" && typeof navigator.share === "function" && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleNativeShare}
                className="w-full text-xs font-semibold flex items-center justify-center gap-1.5 border-gray-200 text-gray-700 hover:bg-gray-50"
              >
                <Share2 className="h-3.5 w-3.5" />
                <span>Share via Device Menu</span>
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsShareDialogOpen(false)}
              className="w-full sm:w-auto text-xs"
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Report Abuse Dialog */}
      <Dialog 
        open={isReportDialogOpen} 
        onOpenChange={(open) => {
          setIsReportDialogOpen(open);
          if (!open && typeof document !== "undefined") {
            document.body.style.pointerEvents = "";
          }
        }}
      >
        <DialogContent 
          className="sm:max-w-md bg-white rounded-2xl p-6"
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            if (typeof document !== "undefined") {
              document.body.style.pointerEvents = "";
            }
          }}
        >
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-rose-700 text-lg">
              <Flag className="h-5 w-5" />
              <span>Report Job Posting</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-gray-500">
              Help us maintain an authentic community. Please choose a reason for reporting this role.
            </DialogDescription>
          </DialogHeader>

          {job && (
            <div className="p-3 bg-gray-50 border border-gray-200/80 rounded-xl text-xs space-y-0.5 mt-2">
              <p className="font-semibold text-gray-900 truncate">{job.title}</p>
              <p className="text-gray-500">{job.company} • {job.location}</p>
            </div>
          )}

          <div className="space-y-4 py-2 mt-2">
            <div>
              <Label className="text-xs font-semibold text-gray-700 mb-2 block">
                Reason for reporting:
              </Label>
              <RadioGroup value={reportReason} onValueChange={setReportReason} className="space-y-1.5">
                <div className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-gray-50 cursor-pointer border border-transparent hover:border-gray-100">
                  <RadioGroupItem value="scam" id="r-scam" />
                  <Label htmlFor="r-scam" className="text-xs font-medium text-gray-700 cursor-pointer flex-1">
                    Misleading, fraudulent, or scam opportunity
                  </Label>
                </div>
                <div className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-gray-50 cursor-pointer border border-transparent hover:border-gray-100">
                  <RadioGroupItem value="expired" id="r-expired" />
                  <Label htmlFor="r-expired" className="text-xs font-medium text-gray-700 cursor-pointer flex-1">
                    Expired, closed, or position already filled
                  </Label>
                </div>
                <div className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-gray-50 cursor-pointer border border-transparent hover:border-gray-100">
                  <RadioGroupItem value="offensive" id="r-offensive" />
                  <Label htmlFor="r-offensive" className="text-xs font-medium text-gray-700 cursor-pointer flex-1">
                    Discriminatory, offensive, or inappropriate content
                  </Label>
                </div>
                <div className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-gray-50 cursor-pointer border border-transparent hover:border-gray-100">
                  <RadioGroupItem value="incorrect" id="r-incorrect" />
                  <Label htmlFor="r-incorrect" className="text-xs font-medium text-gray-700 cursor-pointer flex-1">
                    Inaccurate role details, salary, or company
                  </Label>
                </div>
                <div className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-gray-50 cursor-pointer border border-transparent hover:border-gray-100">
                  <RadioGroupItem value="other" id="r-other" />
                  <Label htmlFor="r-other" className="text-xs font-medium text-gray-700 cursor-pointer flex-1">
                    Other issue
                  </Label>
                </div>
              </RadioGroup>
            </div>

            <div>
              <Label htmlFor="report-details" className="text-xs font-semibold text-gray-700 mb-1.5 block">
                Additional Comments (Optional):
              </Label>
              <Textarea 
                id="report-details"
                placeholder="Please describe the issue or provide any helpful context..."
                className="text-xs min-h-[70px] resize-none border-gray-200"
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-2 mt-2 pt-2 border-t border-gray-100">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsReportDialogOpen(false)}
              disabled={isSubmittingReport}
              className="text-xs border-gray-200"
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold"
              onClick={handleSubmitReport}
              disabled={isSubmittingReport}
            >
              {isSubmittingReport ? "Submitting..." : "Submit Report"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
