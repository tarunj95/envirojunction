"use client";

import React, { useState, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Box, Typography, Stack } from '@mui/material';
import { BusinessCenter, Business } from '@mui/icons-material';
import useEmblaCarousel from 'embla-carousel-react';

export interface SlideItem {
  image: string;
  title: string;
  description?: string;
}

export const defaultSlides: SlideItem[] = [
  {
    image: "/news.jpg",
    title: "Stay Informed on Critical Climate Insights",
    description: "Get real-time updates on environmental news, conservation efforts, global warming reports, and national policy changes."
  },
  {
    image: "/opportunity.jpg",
    title: "Empower Your Career in Sustainability",
    description: "Connect with top-tier organizations and explore thousands of expert vacancies and opportunities in the environmental sector."
  },
  {
    image: "/services.jpg",
    title: "Discover Environmental Services & Solutions",
    description: "Explore comprehensive services, consultancy, and technical solutions tailored for sustainable development and impact."
  },
  {
    image: "/tenders.jpg",
    title: "Global Environmental Tenders at Your Fingertips",
    description: "Access a curated database of high-impact green projects and bidding opportunities across Pan India."
  }
];

export const organisationSlides: SlideItem[] = [
  {
    image: "/On-Demand Specialised Expertise for every Project.png",
    title: "On-Demand Specialised Expertise for every Project"
  },
  {
    image: "/Scale Your Business with Green tenders.png",
    title: "Scale Your Business with Green tenders"
  },
  {
    image: "/Tap Into a Network of Eco Experts.png",
    title: "Tap Into a Network of Eco Experts"
  }
];

export const slides = defaultSlides;

export interface AuthLeftPanelProps {
  role?: string;
  slides?: SlideItem[];
}

export default function AuthLeftPanel({ role, slides: customSlides }: AuthLeftPanelProps = {}) {
  const pathname = usePathname();
  const [searchOrg, setSearchOrg] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      setSearchOrg(params.get('type') === 'organisation' || params.get('role') === 'organisation');
    }
  }, []);

  const isOrg = Boolean(
    role === 'organisation' ||
    role === 'org' ||
    pathname?.includes('/signup/organisation') ||
    searchOrg
  );

  const activeSlides = customSlides || (isOrg ? organisationSlides : defaultSlides);

  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true });
  const [selectedIndex, setSelectedIndex] = useState(0);

  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on('select', onSelect);

    const interval = setInterval(() => {
      emblaApi.scrollNext();
    }, 5000);

    return () => {
      emblaApi.off('select', onSelect);
      clearInterval(interval);
    };
  }, [emblaApi, onSelect]);

  useEffect(() => {
    if (emblaApi) {
      emblaApi.reInit();
      setSelectedIndex(emblaApi.selectedScrollSnap());
    }
  }, [emblaApi, activeSlides]);

  return (
    <>
      {/* Left Section - Carousel & Background Images (Desktop only) */}
      <Box
        sx={{
          display: { xs: 'none', lg: 'flex' },
          flex: 790,
          minHeight: { xs: 'auto', lg: '580px' },
          position: 'relative',
          flexDirection: 'column',
          justifyContent: 'space-between',
          p: { xs: 4, lg: 5, xl: 6 },
          py: { xs: 3, lg: 4, xl: 6 },
          '@media (max-height: 850px)': {
            py: 3,
            px: 4,
          },
          '@media (max-height: 700px)': {
            py: 2.5,
            px: 3.5,
          },
          color: 'white',
          overflow: 'hidden',
          bgcolor: '#0d6648' // Fallback color
        }}
      >
        {activeSlides.map((slide, index) => (
          <Box
            key={slide.image || index}
            sx={{
              position: 'absolute',
              inset: 0,
              opacity: selectedIndex === index ? 1 : 0,
              transition: 'opacity 0.8s ease-in-out',
              zIndex: 0
            }}
          >
            <img
              src={slide.image}
              alt={slide.title}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                objectPosition: 'top center',
                position: 'absolute',
                inset: 0
              }}
            />
            <Box
              sx={{
                position: 'absolute',
                inset: 0,
                background: 'linear-gradient(0deg, rgba(13, 102, 72, 1) 0%, rgba(255, 255, 255, 0) 45%)',
                zIndex: 1
              }}
            />
          </Box>
        ))}

        {/* Content Layer */}
        <Box sx={{ zIndex: 1, position: 'relative', display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
          <Box>
            <Box
              sx={{
                mb: { xs: 4, lg: '160px', xl: '200px' },
                '@media (max-height: 950px)': {
                  mb: '110px',
                },
                '@media (max-height: 850px)': {
                  mb: '70px',
                },
                '@media (max-height: 720px)': {
                  mb: '35px',
                },
                '@media (max-height: 620px)': {
                  mb: '20px',
                }
              }}
            >
              <Link href="/" className="flex items-center gap-2 mr-8">
                <img src="/Enviro Logo Green option ( Horizontal ) (1).svg" alt="EnviroJunction Logo" className="h-[1.5rem] w-auto" />
              </Link>
            </Box>

            {/* Carousel Container */}
            <Box ref={emblaRef} sx={{ overflow: 'hidden', mb: 2 }}>
              <Box sx={{ display: 'flex' }}>
                {activeSlides.map((slide, index) => (
                  <Box
                    key={slide.image || index}
                    sx={{
                      flex: '0 0 100%',
                      minWidth: 0,
                    }}
                  >
                      <Typography
                        variant="h3"
                        sx={{
                          fontFamily: 'Inter, sans-serif',
                          fontWeight: 700,
                          fontSize: '42px',
                          lineHeight: '48px',
                          letterSpacing: '0%',
                          color: '#0d6648',
                          mb: slide.description ? { xs: 1.5, xl: 2 } : 0,
                          '@media (max-height: 850px)': {
                            mb: slide.description ? 1 : 0,
                          },
                          maxWidth: '550px'
                        }}
                      >
                        {slide.title}
                      </Typography>
                      {slide.description && (
                        <Typography
                          variant="body1"
                          sx={{
                            fontFamily: 'Inter, sans-serif',
                            fontWeight: 600,
                            fontSize: '14px',
                            lineHeight: '20px',
                            letterSpacing: '0%',
                            color: '#0d6648',
                            opacity: 0.9,
                            mb: { xs: 2, xl: 4 },
                            '@media (max-height: 850px)': {
                              mb: 1.5,
                            },
                            maxWidth: '520px'
                          }}
                        >
                          {slide.description}
                        </Typography>
                      )}
                    </Box>
                  ))}
              </Box>
            </Box>
          </Box>

          <Box>
            {/* Stats Stack */}
            <Stack
              direction="row"
              spacing={{ xs: 2.5, xl: 4 }}
              sx={{
                mb: { xs: 3, xl: 6 },
                '@media (max-height: 850px)': {
                  mb: 2.5,
                },
                '@media (max-height: 700px)': {
                  mb: 1.5,
                }
              }}
            >
              {[
                { icon: <BusinessCenter />, value: '1,75,324', label: 'Live Job' },
                { icon: <Business />, value: '97,354', label: 'Companies' },
                { icon: <BusinessCenter />, value: '7,532', label: 'New Jobs' }
              ].map((stat, idx) => (
                <Stack key={idx} spacing={{ xs: 0.5, xl: 1 }}>
                  <Box sx={{
                    bgcolor: 'rgba(255,255,255,0.1)',
                    width: 44,
                    height: 44,
                    borderRadius: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backdropFilter: 'blur(4px)'
                  }}>
                    {stat.icon}
                  </Box>
                  <Typography variant="h6" sx={{ fontWeight: 700 }}>{stat.value}</Typography>
                  <Typography variant="caption" sx={{ opacity: 0.7, textTransform: 'uppercase', letterSpacing: 1 }}>
                    {stat.label}
                  </Typography>
                </Stack>
              ))}
            </Stack>

            {/* Pagination Indicators */}
            <Stack direction="row" spacing={1}>
              {activeSlides.map((_, index) => (
                <Box
                  key={index}
                  onClick={() => emblaApi?.scrollTo(index)}
                  sx={{
                    width: selectedIndex === index ? 40 : 40,
                    height: 6,
                    borderRadius: 3,
                    bgcolor: selectedIndex === index ? 'white' : 'rgba(255,255,255,0.3)',
                    cursor: 'pointer',
                    transition: 'all 0.3s ease'
                  }}
                />
              ))}
            </Stack>
          </Box>
        </Box>
      </Box>
    </>
  );
}
