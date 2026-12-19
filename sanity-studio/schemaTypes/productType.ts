import {
  TrolleyIcon,
  ImagesIcon,
  ControlsIcon,
  CreditCardIcon,
  DownloadIcon,
  LinkIcon,
  ArchiveIcon,
  ComposeIcon,
} from '@sanity/icons'
import {defineType, defineField, defineArrayMember} from 'sanity'

export const productType = defineType({
  name: 'product',
  title: 'Product',
  type: 'document',
  icon: TrolleyIcon,
  groups: [
    {name: 'overview', title: 'Overview', icon: ComposeIcon, default: true},
    {name: 'media', title: 'Media', icon: ImagesIcon},
    {name: 'specs', title: 'Dimensions & Specs', icon: ControlsIcon},
    {name: 'pricing', title: 'Pricing', icon: CreditCardIcon},
    {name: 'downloads', title: 'Downloads', icon: DownloadIcon},
    {name: 'relationships', title: 'Relationships', icon: LinkIcon},
    {name: 'legacy', title: 'Legacy / Migration', icon: ArchiveIcon},
  ],
  fields: [
    // ── Overview ────────────────────────────────────────────
    defineField({
      name: 'title',
      title: 'Product Name',
      type: 'string',
      group: 'overview',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      group: 'overview',
      options: {
        source: 'title',
        maxLength: 96,
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'productTypeRef',
      title: 'Product Category',
      type: 'reference',
      group: 'overview',
      to: [{type: 'productCategory'}],
      description: 'Primary browsing category (Guest Seating, Lounge Seating, Tables & Table Tops, Occasional Seating, Outdoor Living, or C2M - Cool 2 Mix).',
    }),
    defineField({
      name: 'familyRef',
      title: 'Collection',
      type: 'reference',
      group: 'overview',
      to: [{type: 'family'}],
      description: 'Product collection / family (e.g. Arte, Alba, Riva).',
    }),
    defineField({
      name: 'designerRef',
      title: 'Designer',
      type: 'reference',
      group: 'overview',
      to: [{type: 'designer'}],
      description: 'Normalized designer profile linked to this product.',
    }),
    defineField({
      name: 'madeIn',
      title: 'Made In',
      type: 'string',
      group: 'overview',
      description: 'Country of manufacture, e.g. Italy',
    }),
    defineField({
      name: 'description',
      title: 'Description / Specifications',
      type: 'text',
      rows: 5,
      group: 'overview',
    }),
    defineField({
      name: 'isFeatured',
      title: 'Featured Highlight (Homepage)',
      type: 'boolean',
      group: 'overview',
      description: 'Toggle ON to feature this product in the Homepage Featured Highlights section.',
      initialValue: false,
    }),
    defineField({
      name: 'isNewArrival',
      title: 'What\'s New / New Arrival',
      type: 'boolean',
      group: 'overview',
      initialValue: false,
    }),
    defineField({
      name: 'materials',
      title: 'Materials / Construction',
      type: 'array',
      group: 'overview',
      of: [defineArrayMember({type: 'string'})],
      options: {layout: 'tags'},
      description: 'Buyer-facing material and construction signals (e.g. Wood, Upholstery, Chrome).',
    }),
    defineField({
      name: 'features',
      title: 'Features',
      type: 'array',
      group: 'overview',
      of: [defineArrayMember({type: 'string'})],
      options: {layout: 'tags'},
      description: 'Functional attributes such as Ready to Ship, Stacking, Swivel, Outdoor, or Sled.',
    }),

    // ── Media ───────────────────────────────────────────────
    defineField({
      name: 'mainImage',
      title: 'Main Product Image',
      type: 'image',
      group: 'media',
      options: {
        hotspot: true,
      },
      fields: [
        {
          name: 'alt',
          type: 'string',
          title: 'Alternative Text',
        },
      ],
    }),
    defineField({
      name: 'gallery',
      title: 'Gallery Images',
      type: 'array',
      group: 'media',
      of: [
        defineArrayMember({
          type: 'image',
          options: {hotspot: true},
          fields: [
            defineField({
              name: 'isInstallation',
              title: 'Show in Installation Gallery?',
              type: 'boolean',
              initialValue: true,
              description: 'Toggle on to feature this photo in the Installation Gallery.',
            }),
            defineField({
              name: 'projectName',
              title: 'Project / Venue Name',
              type: 'string',
              description: 'e.g. Hilton Austin Dining Room, Marriott Marquis Chicago',
            }),
            defineField({
              name: 'alt',
              title: 'Alternative Text',
              type: 'string',
            }),
          ],
        }),
      ],
    }),

    // ── Dimensions & Specs ──────────────────────────────────
    defineField({
      name: 'overallHeight',
      title: 'Overall Height (in)',
      type: 'string',
      group: 'specs',
    }),
    defineField({
      name: 'overallWidth',
      title: 'Overall Width (in)',
      type: 'string',
      group: 'specs',
    }),
    defineField({
      name: 'overallDepth',
      title: 'Overall Depth (in)',
      type: 'string',
      group: 'specs',
    }),
    defineField({
      name: 'seatHeight',
      title: 'Seat Height (in)',
      type: 'string',
      group: 'specs',
    }),
    defineField({
      name: 'armHeight',
      title: 'Arm Height (in)',
      type: 'string',
      group: 'specs',
      description: 'Floor to armrest height (for armchairs and lounge seating with arms)',
    }),
    defineField({
      name: 'weight',
      title: 'Weight (lbs)',
      type: 'string',
      group: 'specs',
    }),
    defineField({
      name: 'com',
      title: 'COM (yards)',
      type: 'string',
      group: 'specs',
      description: "Customer's Own Material yardage",
    }),
    defineField({
      name: 'stacking',
      title: 'Stacking',
      type: 'string',
      group: 'specs',
      description: 'e.g. No, Yes, 4-high',
    }),

    // ── Pricing ─────────────────────────────────────────────
    defineField({
      name: 'startingPrice',
      title: 'Starting List Price ($ USD)',
      type: 'number',
      group: 'pricing',
      description: 'Base list price starting tier from 2026 Price List',
    }),
    defineField({
      name: 'comPrice',
      title: 'COM Base Price ($ USD)',
      type: 'number',
      group: 'pricing',
    }),
    defineField({
      name: 'colPrice',
      title: 'COL Base Price ($ USD)',
      type: 'number',
      group: 'pricing',
    }),
    defineField({
      name: 'leatherPrice',
      title: 'Leather Price ($ USD)',
      type: 'number',
      group: 'pricing',
    }),
    defineField({
      name: 'woodSeatPrice',
      title: 'Wood Seat Price ($ USD)',
      type: 'number',
      group: 'pricing',
    }),
    defineField({
      name: 'comYardage',
      title: 'COM Required Yardage',
      type: 'number',
      group: 'pricing',
    }),

    // ── Downloads (PDF / CAD / 3D / Revit) ──────────────────
    defineField({
      name: 'productPdfs',
      title: 'Product PDFs',
      type: 'array',
      group: 'downloads',
      of: [
        {
          type: 'object',
          fields: [
            defineField({
              name: 'title',
              title: 'Title',
              type: 'string',
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'file',
              title: 'PDF File',
              type: 'file',
              options: {
                accept: 'application/pdf',
              },
            }),
            defineField({
              name: 'sourceUrl',
              title: 'Original WordPress URL',
              type: 'url',
              readOnly: true,
            }),
          ],
          preview: {
            select: {
              title: 'title',
              subtitle: 'sourceUrl',
            },
          },
        },
      ],
      description: 'Product-specific PDF spec sheets.',
    }),
    defineField({
      name: 'technicalDrawings',
      title: 'Technical Drawings',
      type: 'array',
      group: 'downloads',
      of: [
        {
          type: 'object',
          fields: [
            defineField({
              name: 'title',
              title: 'Title',
              type: 'string',
              description: 'e.g. RIVA-3RSL Technical Drawing',
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'file',
              title: 'File (DWG / PDF)',
              type: 'file',
              options: {
                accept: '.dwg,.pdf,.dxf',
              },
            }),
          ],
          preview: {
            select: {
              title: 'title',
            },
          },
        },
      ],
      description: 'CAD technical drawings (DWG, PDF, DXF) available for download.',
    }),
    defineField({
      name: 'files3d',
      title: '3D Files',
      type: 'array',
      group: 'downloads',
      of: [
        {
          type: 'object',
          fields: [
            defineField({
              name: 'title',
              title: 'Title',
              type: 'string',
              description: 'e.g. RIVA-3RSL 3DS Max File',
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'file',
              title: 'File (STEP / OBJ / SKP / 3DS / etc.)',
              type: 'file',
              options: {
                accept: '.step,.stp,.obj,.skp,.3ds,.fbx,.iges,.igs,.stl',
              },
            }),
          ],
          preview: {
            select: {
              title: 'title',
            },
          },
        },
      ],
      description: '3D model files (STEP, OBJ, SKP, etc.) available for download.',
    }),
    defineField({
      name: 'zipFiles',
      title: 'Archive / ZIP Files',
      type: 'array',
      group: 'downloads',
      of: [
        {
          type: 'object',
          fields: [
            defineField({
              name: 'title',
              title: 'Title',
              type: 'string',
              description: 'e.g. RIVA-3RSL Revit File',
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'file',
              title: 'File (ZIP / RAR)',
              type: 'file',
              options: {
                accept: '.zip,.rar,.7z',
              },
            }),
          ],
          preview: {
            select: {
              title: 'title',
            },
          },
        },
      ],
      description: 'Archive/zip files (Revit, BIM, etc.) available for download.',
    }),

    // ── Relationships ───────────────────────────────────────
    defineField({
      name: 'fromThisCollection',
      title: 'From This Collection',
      type: 'array',
      group: 'relationships',
      description: 'Ordered product references shown in "From This Collection".',
      of: [defineArrayMember({type: 'reference', to: [{type: 'product'}]})],
    }),
    defineField({
      name: 'youMayAlsoLike',
      title: 'You May Also Like',
      type: 'array',
      group: 'relationships',
      description: 'Ordered product references shown in "You May Also Like".',
      of: [defineArrayMember({type: 'reference', to: [{type: 'product'}]})],
    }),

    // ── Legacy / Migration ──────────────────────────────────
    defineField({
      name: 'designer',
      title: 'Legacy Designer Text',
      type: 'string',
      group: 'legacy',
      description: 'Legacy plain-text designer label kept for backwards compatibility.',
    }),
    defineField({
      name: 'family',
      title: 'Legacy Collection Text',
      type: 'string',
      group: 'legacy',
      description: 'Legacy plain-text collection label.',
    }),
    defineField({
      name: 'productType',
      title: 'Legacy Product Type Text',
      type: 'string',
      group: 'legacy',
      description: 'Legacy granular product type (e.g. Side Chairs, Barstools).',
    }),
    defineField({
      name: 'categories',
      title: 'Legacy Product Categories',
      type: 'array',
      group: 'legacy',
      of: [defineArrayMember({type: 'string'})],
      options: {layout: 'tags'},
      readOnly: true,
      description: 'Raw WordPress category values kept for frontend query compatibility.',
    }),
    defineField({
      name: 'tags',
      title: 'Legacy Product Tags',
      type: 'array',
      group: 'legacy',
      of: [defineArrayMember({type: 'string'})],
      options: {layout: 'tags'},
      readOnly: true,
      description: 'Raw WordPress tag values.',
    }),
    defineField({
      name: 'legacyCategories',
      title: 'Legacy Categories Snapshot',
      type: 'array',
      group: 'legacy',
      of: [defineArrayMember({type: 'string'})],
      readOnly: true,
    }),
    defineField({
      name: 'legacyTags',
      title: 'Legacy Tags Snapshot',
      type: 'array',
      group: 'legacy',
      of: [defineArrayMember({type: 'string'})],
      readOnly: true,
    }),
    defineField({
      name: 'imageUrl',
      title: 'Legacy Image URL',
      type: 'url',
      group: 'legacy',
      readOnly: true,
    }),
    defineField({
      name: 'galleryUrls',
      title: 'Legacy Gallery URLs',
      type: 'array',
      group: 'legacy',
      of: [defineArrayMember({type: 'url'})],
      readOnly: true,
    }),
    defineField({
      name: 'legacyRelatedProductIds',
      title: 'Legacy Related Product IDs',
      type: 'object',
      group: 'legacy',
      readOnly: true,
      fields: [
        defineField({
          name: 'fromThisCollection',
          title: 'From This Collection WP IDs',
          type: 'array',
          of: [defineArrayMember({type: 'string'})],
        }),
        defineField({
          name: 'youMayAlsoLike',
          title: 'You May Also Like WP IDs',
          type: 'array',
          of: [defineArrayMember({type: 'string'})],
        }),
      ],
    }),
    defineField({
      name: 'wpPostId',
      title: 'WordPress Post ID',
      type: 'number',
      group: 'legacy',
      readOnly: true,
    }),
  ],
  preview: {
    select: {
      title: 'title',
      designerRefName: 'designerRef.name',
      designerLegacy: 'designer',
      categoryTitle: 'productTypeRef.title',
      media: 'mainImage',
    },
    prepare({title, designerRefName, designerLegacy, categoryTitle, media}) {
      const designer = designerRefName || designerLegacy
      const parts = [categoryTitle, designer].filter(Boolean)
      return {
        title,
        subtitle: parts.length > 0 ? parts.join(' • ') : undefined,
        media,
      }
    },
  },
})
