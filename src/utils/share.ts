export type SocialPlatform = "linkedin" | "twitter" | "facebook" | "whatsapp" | "email" | "pinterest";

export interface ShareOptions {
  url?: string;
  title: string;
  company?: string;
  text?: string;
  path?: string;
}

/**
 * Returns a valid canonical URL suitable for social media scrapers (e.g., Facebook, Twitter).
 * If running on localhost/private IP, defaults to the production domain https://www.envirojunction.com.
 */
export function getShareableUrl(customUrl?: string, path?: string): string {
  if (customUrl && !customUrl.includes("localhost") && !customUrl.includes("127.0.0.1")) {
    return customUrl;
  }

  if (typeof window !== "undefined") {
    const isLocal = window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1";
    if (!isLocal) {
      return customUrl || window.location.href;
    }
  }

  // Fallback for localhost / server-side rendering
  const cleanPath = path ? (path.startsWith("/") ? path : `/${path}`) : "/jobs";
  return `https://www.envirojunction.com${cleanPath}`;
}

/**
 * Opens a popup window or triggers sharing for the given social platform.
 */
export function shareToSocial(platform: SocialPlatform, options: ShareOptions): void {
  const url = getShareableUrl(options.url, options.path);
  const companyPart = options.company ? ` at ${options.company}` : "";
  const title = options.title ? `${options.title}${companyPart}` : "Environmental Job Opportunity";
  const defaultText = `Check out this opportunity: ${title} on EnviroJunction`;
  const text = options.text || defaultText;

  let shareUrl = "";

  switch (platform) {
    case "linkedin":
      shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
      break;
    case "twitter":
      // Both twitter.com and x.com share endpoints
      shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}&hashtags=EnvironmentalJobs,EnviroJunction,Hiring`;
      break;
    case "facebook":
      shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(text)}`;
      break;
    case "whatsapp":
      shareUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(`${text}\n${url}`)}`;
      break;
    case "pinterest":
      shareUrl = `https://pinterest.com/pin/create/button/?url=${encodeURIComponent(url)}&description=${encodeURIComponent(text)}`;
      break;
    case "email":
      if (typeof window !== "undefined") {
        window.location.href = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(`${text}\n\n${url}`)}`;
      }
      return;
  }

  if (shareUrl && typeof window !== "undefined") {
    const width = 640;
    const height = 540;
    const left = Math.max(0, (window.innerWidth - width) / 2 + window.screenX);
    const top = Math.max(0, (window.innerHeight - height) / 2 + window.screenY);
    const windowFeatures = `toolbar=no,location=no,status=no,menubar=no,scrollbars=yes,resizable=yes,width=${width},height=${height},top=${top},left=${left}`;

    const newWindow = window.open(shareUrl, `Share on ${platform}`, windowFeatures);
    if (!newWindow || newWindow.closed || typeof newWindow.closed === "undefined") {
      window.open(shareUrl, "_blank", "noopener,noreferrer");
    }
  }
}

/**
 * Copies a link to the clipboard with fallback.
 */
export async function copyShareLink(text: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  if (typeof document !== "undefined") {
    try {
      const textArea = document.createElement("textarea");
      textArea.value = text;
      textArea.style.position = "fixed";
      textArea.style.opacity = "0";
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      const successful = document.execCommand("copy");
      document.body.removeChild(textArea);
      return successful;
    } catch {
      return false;
    }
  }

  return false;
}
