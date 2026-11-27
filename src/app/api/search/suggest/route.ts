import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSmartSearchExpansions, PRODUCT_SYNONYMS } from "@/lib/search-utils";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = (searchParams.get("q") || "").trim();

    if (!query) {
      // Return popular search tags & category recommendations
      const categories = await prisma.category.findMany({
        where: { isActive: true },
        take: 6,
        select: { name: true, slug: true },
      });

      const popularKeywords = [
        { label: "পর্দা (Curtains)", query: "পর্দা", category: "porda" },
        { label: "দোলনা (Swing)", query: "দোলনা", category: "dolna" },
        { label: "বেডশিট (Bedsheet)", query: "বেডশিট", category: "bedding" },
        { label: "মশারি (Mosquito Net)", query: "মশারি", category: "moshari" },
        { label: "স্বর্ন সূতা", query: "স্বর্ন", category: "porda" },
        { label: "গোলাপ লাল", query: "গোলাপ", category: "porda" },
      ];

      return NextResponse.json({
        success: true,
        suggestions: [],
        categories,
        popularKeywords,
      });
    }

    const { expandedTerms, suggestedCorrection, matchedCategorySlug } = getSmartSearchExpansions(query);

    // Build search conditions
    const orConditions: any[] = [];
    for (const term of expandedTerms) {
      orConditions.push({ name: { contains: term, mode: "insensitive" } });
      orConditions.push({ description: { contains: term, mode: "insensitive" } });
      orConditions.push({ sku: { contains: term, mode: "insensitive" } });
      orConditions.push({ category: { name: { contains: term, mode: "insensitive" } } });
      orConditions.push({
        variants: {
          some: {
            variantName: { contains: term, mode: "insensitive" },
          },
        },
      });
    }

    // Fetch matched products (top 8 for auto-complete dropdown)
    const products = await prisma.product.findMany({
      where: {
        isActive: true,
        OR: orConditions,
      },
      take: 8,
      include: {
        images: {
          orderBy: { displayOrder: "asc" },
          take: 1,
        },
        category: {
          select: { name: true, slug: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // Check matching categories
    const matchingCategories = await prisma.category.findMany({
      where: {
        isActive: true,
        OR: expandedTerms.map((t) => ({
          name: { contains: t, mode: "insensitive" },
        })),
      },
      take: 3,
      select: { name: true, slug: true },
    });

    // Also include dictionary matched category if not already in list
    if (matchedCategorySlug && !matchingCategories.some((c) => c.slug === matchedCategorySlug)) {
      const extraCat = await prisma.category.findUnique({
        where: { slug: matchedCategorySlug },
        select: { name: true, slug: true },
      });
      if (extraCat) {
        matchingCategories.push(extraCat);
      }
    }

    return NextResponse.json({
      success: true,
      products,
      categories: matchingCategories,
      suggestedCorrection: suggestedCorrection || null,
      expandedTerms: expandedTerms.slice(0, 5),
    });
  } catch (error) {
    console.error("Error in search suggest:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
