import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { getSmartSearchExpansions } from "@/lib/search-utils";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("q") || "";
    const categorySlug = searchParams.get("category") || "";
    const minPrice = parseFloat(searchParams.get("minPrice") || "0");
    const maxPrice = parseFloat(searchParams.get("maxPrice") || "9999999");
    const sort = searchParams.get("sort") || "latest"; // latest, price_asc, price_desc, rating
    const isBanner = searchParams.get("isBanner") === "true";
    const color = searchParams.get("color") || "";
    const size = searchParams.get("size") || "";
    const brand = searchParams.get("brand") || "";

    // Build Prisma query filters
    const whereClause: any = {
      isActive: true,
      price: {
        gte: minPrice,
        lte: maxPrice,
      },
    };

    if (isBanner) {
      whereClause.isBanner = true;
    }

    let smartExpansions: {
      expandedTerms: string[];
      suggestedCorrection?: string;
      matchedCategorySlug?: string;
    } = { expandedTerms: [] };

    // Filter by keyword query with smart phonetics & typo expansion
    if (query) {
      smartExpansions = getSmartSearchExpansions(query);
      const searchTerms = smartExpansions.expandedTerms;

      const orConditions: any[] = [];
      for (const term of searchTerms) {
        orConditions.push({ name: { contains: term, mode: "insensitive" } });
        orConditions.push({ description: { contains: term, mode: "insensitive" } });
        orConditions.push({ sku: { contains: term, mode: "insensitive" } });
        orConditions.push({ additionalInfo: { contains: term, mode: "insensitive" } });
        orConditions.push({ category: { name: { contains: term, mode: "insensitive" } } });
        orConditions.push({
          variants: {
            some: {
              variantName: { contains: term, mode: "insensitive" },
            },
          },
        });
      }

      whereClause.OR = orConditions;
    }

    // Color filter
    if (color) {
      const colorSynonyms: Record<string, string[]> = {
        red: ["লাল", "red", "lal", "গোলাপ"],
        blue: ["নীল", "blue", "nil"],
        green: ["সবুজ", "green", "sobuj"],
        gold: ["স্বর্ন", "স্বর্ণ", "gold", "golden", "sorno"],
        white: ["সাদা", "white", "sada"],
        black: ["কালো", "black", "kalo"],
        pink: ["গোলাপি", "pink", "rose"],
      };

      const colorTerms = colorSynonyms[color.toLowerCase()] || [color];
      const colorOr = colorTerms.flatMap((term) => [
        { name: { contains: term, mode: "insensitive" } },
        { description: { contains: term, mode: "insensitive" } },
        { additionalInfo: { contains: term, mode: "insensitive" } },
        {
          variants: {
            some: {
              variantName: { contains: term, mode: "insensitive" },
            },
          },
        },
      ]);

      if (whereClause.AND) {
        whereClause.AND.push({ OR: colorOr });
      } else {
        whereClause.AND = [{ OR: colorOr }];
      }
    }

    // Size filter
    if (size) {
      const sizeOr = [
        { name: { contains: size, mode: "insensitive" } },
        { description: { contains: size, mode: "insensitive" } },
        { additionalInfo: { contains: size, mode: "insensitive" } },
        {
          variants: {
            some: {
              variantName: { contains: size, mode: "insensitive" },
            },
          },
        },
      ];

      if (whereClause.AND) {
        whereClause.AND.push({ OR: sizeOr });
      } else {
        whereClause.AND = [{ OR: sizeOr }];
      }
    }

    // Brand filter (Grihokathon / C&B Mart / Standard)
    if (brand) {
      const brandOr = [
        { name: { contains: brand, mode: "insensitive" } },
        { description: { contains: brand, mode: "insensitive" } },
        { additionalInfo: { contains: brand, mode: "insensitive" } },
      ];

      if (whereClause.AND) {
        whereClause.AND.push({ OR: brandOr });
      } else {
        whereClause.AND = [{ OR: brandOr }];
      }
    }

    // Filter by category slug or special "offers" tag
    if (categorySlug) {
      if (categorySlug === "offers") {
        whereClause.compareAtPrice = { gt: 0 };
      } else {
        whereClause.category = {
          slug: categorySlug,
        };
      }
    }

    // Define Sorting
    let orderByClause: any = { createdAt: "desc" };
    if (sort === "price_asc") {
      orderByClause = { price: "asc" };
    } else if (sort === "price_desc") {
      orderByClause = { price: "desc" };
    }

    // Fetch Products with primary images and variants
    const products = await prisma.product.findMany({
      where: whereClause,
      include: {
        images: {
          orderBy: { displayOrder: "asc" },
        },
        variants: true,
        category: {
          select: { name: true, slug: true },
        },
      },
      orderBy: orderByClause,
    });

    return NextResponse.json({
      success: true,
      products,
      suggestion: smartExpansions.suggestedCorrection || null,
      matchedCategory: smartExpansions.matchedCategorySlug || null,
    });
  } catch (error) {
    console.error("Error fetching products:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
