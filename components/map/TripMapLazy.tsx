"use client";
import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui";
export const TripMapLazy = dynamic(() => import("./TripMap"), { ssr: false, loading: () => <Skeleton className="h-[340px] w-full" /> });
