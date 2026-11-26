"use client";

import type { Job } from "@/lib/types";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { getJobEnvironmentalTags } from "@/utils/environmentalTags";
import {
  Share2,
  Linkedin,
  Twitter,
  Facebook,
  MessageCircle,
  Copy,
  Check,
} from "lucide-react";
import { shareToSocial, copyShareLink, getShareableUrl, SocialPlatform } from "@/utils/share";
import { useToast } from "@/hooks/use-toast";

export function JobCard({ 
  job, 
  viewMode = 'list',
  currentPage = 1,
}: { 
  job: Job; 
  viewMode?: 'list' | 'grid';
  currentPage?: number;
}) {
  const percentApplied = job.applied && job.capacity ? Math.round((job.applied / job.capacity) * 100) : 0;
  const [imgError, setImgError] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const { toast } = useToast();

  const handleShare = (platform: SocialPlatform, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toast({
      title: `Sharing on ${platform === 'twitter' ? 'Twitter / X' : platform.charAt(0).toUpperCase() + platform.slice(1)}`,
      description: "Opening share window...",
    });
    shareToSocial(platform, {
      path: `/jobs/${job.id}`,
      title: job.title,
      company: job.company,
    });
  };

  const handleCopyLink = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const url = getShareableUrl(undefined, `/jobs/${job.id}`);
    const success = await copyShareLink(url);
    if (success) {
      setIsCopied(true);
      toast({
        title: "Link Copied!",
        description: "Job posting link copied to clipboard.",
      });
      setTimeout(() => setIsCopied(false), 2000);
    }
  };

  const displayTags = (job.tags && job.tags.length > 0)
    ? job.tags
    : getJobEnvironmentalTags({
        title: job.title,
        description: job.description,
        company: job.company,
        type: job.type,
      });

  const isGrid = viewMode === 'grid';
  const detailHref = `/jobs/${job.id}${currentPage > 1 ? `?fromPage=${currentPage}` : ""}`;

  return (
    <Card className="transition-shadow duration-300 hover:shadow-xl h-full border border-gray-200 w-full overflow-hidden">
      <CardContent className={cn("p-5 h-full flex gap-4", isGrid ? "flex-col justify-between" : "flex-col md:flex-row md:items-center")}>
        {/* Left: Logo */}
        <div className="flex-shrink-0 flex items-center justify-center h-14 w-14 border border-emerald-100 rounded-xl bg-emerald-50 text-[#315D40] font-bold text-xl uppercase select-none">
          {job.company ? job.company.charAt(0).toUpperCase() : "J"}
        </div>

        {/* Middle: Details */}
        <div className="flex-grow min-w-0">
          <Link href={detailHref} scroll={true} className="hover:underline">
            <h3 className="font-semibold text-lg hover:text-emerald-700 transition-colors truncate">
              {job.title}
            </h3>
          </Link>
          <p className="text-sm text-gray-500 mt-1">
            <span className="font-medium text-gray-700">{job.company}</span> • {job.location}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge variant="secondary" className="bg-emerald-50 text-[#315D40] border border-emerald-100 rounded-full px-2.5 py-0.5 text-xs font-semibold">
              {job.type}
            </Badge>
            <Badge variant="outline" className="bg-emerald-50/40 text-emerald-800 border-emerald-200 rounded-full px-2.5 py-0.5 text-xs font-medium">
              {job.type === "Full-Time" ? "₹50k - ₹80k / mo" : "₹15k - ₹25k / mo"}
            </Badge>
            {displayTags.map((tag) => (
              <Badge 
                key={tag} 
                variant="outline" 
                className="rounded-full px-2.5 py-0.5 text-xs font-normal border-gray-200 text-gray-600 bg-white"
              >
                {tag}
              </Badge>
            ))}
          </div>
        </div>

        {/* Right: Apply & Progress & Share */}
        <div className={cn("flex items-center gap-2 flex-shrink-0", isGrid ? "w-full mt-2" : "w-full md:w-auto ml-auto mt-4 md:mt-0")}>
          <Link href={detailHref} scroll={true} className="flex-1 md:flex-none">
            <Button className="w-full md:w-32 bg-[#315D40] hover:bg-[#254A32] text-white">View Details</Button>
          </Link>
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
              <Button 
                variant="outline" 
                size="icon" 
                className="h-10 w-10 border-gray-200 text-gray-500 hover:text-[#315D40] hover:bg-emerald-50 rounded-lg flex-shrink-0 cursor-pointer"
                title="Share Job on Socials"
                aria-label="Share Job on Socials"
              >
                <Share2 className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48 bg-white border border-gray-100 rounded-xl shadow-lg p-1.5 z-50">
              <DropdownMenuItem 
                onClick={(e) => handleShare('linkedin', e)} 
                className="cursor-pointer text-xs font-medium py-2 px-2.5 rounded-lg flex items-center gap-2 text-gray-700 hover:bg-[#0A66C2]/10 hover:text-[#0A66C2]"
              >
                <Linkedin className="h-3.5 w-3.5 text-[#0A66C2] fill-[#0A66C2]" />
                <span>Share on LinkedIn</span>
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={(e) => handleShare('whatsapp', e)} 
                className="cursor-pointer text-xs font-medium py-2 px-2.5 rounded-lg flex items-center gap-2 text-gray-700 hover:bg-[#25D366]/10 hover:text-[#25D366]"
              >
                <MessageCircle className="h-3.5 w-3.5 text-[#25D366]" />
                <span>Share on WhatsApp</span>
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={(e) => handleShare('twitter', e)} 
                className="cursor-pointer text-xs font-medium py-2 px-2.5 rounded-lg flex items-center gap-2 text-gray-700 hover:bg-[#1DA1F2]/10 hover:text-[#1DA1F2]"
              >
                <Twitter className="h-3.5 w-3.5 text-[#1DA1F2] fill-[#1DA1F2]" />
                <span>Share on Twitter / X</span>
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={(e) => handleShare('facebook', e)} 
                className="cursor-pointer text-xs font-medium py-2 px-2.5 rounded-lg flex items-center gap-2 text-gray-700 hover:bg-[#1877F2]/10 hover:text-[#1877F2]"
              >
                <Facebook className="h-3.5 w-3.5 text-[#1877F2] fill-[#1877F2]" />
                <span>Share on Facebook</span>
              </DropdownMenuItem>
              <DropdownMenuItem 
                onClick={handleCopyLink} 
                className="cursor-pointer text-xs font-medium py-2 px-2.5 rounded-lg flex items-center gap-2 text-gray-700 hover:bg-emerald-50 hover:text-emerald-700 border-t border-gray-100 mt-1 pt-2"
              >
                {isCopied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-gray-500" />}
                <span>{isCopied ? "Link Copied!" : "Copy Job Link"}</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardContent>
    </Card>
  );
}
