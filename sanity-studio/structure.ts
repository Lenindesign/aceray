import type {StructureResolver} from 'sanity/structure'
import {
  CogIcon,
  TrolleyIcon,
  TagsIcon,
  UserIcon,
  StarIcon,
  SparklesIcon,
  RocketIcon,
  WarningOutlineIcon,
  DocumentTextIcon,
  UsersIcon,
  FolderIcon,
} from '@sanity/icons'

const HIDDEN_TYPES = new Set([
  'siteSettings',
  'product',
  'productCategory',
  'family',
  'designer',
  'post',
  'author',
  'media.tag',
  'media.folder',
  'imageAsset',
])

export const structure: StructureResolver = (S) =>
  S.list()
    .title('Aceray Content')
    .items([
      // ── Homepage & Site Settings Singleton ───────────────
      S.listItem()
        .title('Homepage & Site Settings')
        .id('siteSettings')
        .icon(CogIcon)
        .child(
          S.document()
            .schemaType('siteSettings')
            .documentId('siteSettings')
            .title('Homepage & Site Settings')
        ),

      S.divider(),

      // ── Products (with filtered views) ───────────────────
      S.listItem()
        .title('Products')
        .icon(TrolleyIcon)
        .child(
          S.list()
            .title('Products')
            .items([
              S.listItem()
                .title('All Products')
                .icon(TrolleyIcon)
                .child(
                  S.documentTypeList('product')
                    .title('All Products')
                    .defaultOrdering([{field: 'title', direction: 'asc'}])
                ),

              S.divider(),

              S.listItem()
                .title('By Category')
                .icon(FolderIcon)
                .child(
                  S.documentTypeList('productCategory')
                    .title('Products by Category')
                    .defaultOrdering([{field: 'order', direction: 'asc'}])
                    .child((categoryId) =>
                      S.documentList()
                        .title('Products')
                        .schemaType('product')
                        .filter('_type == "product" && productTypeRef._ref == $categoryId')
                        .params({categoryId})
                        .defaultOrdering([{field: 'title', direction: 'asc'}])
                    )
                ),

              S.listItem()
                .title('By Collection')
                .icon(TagsIcon)
                .child(
                  S.documentTypeList('family')
                    .title('Products by Collection')
                    .defaultOrdering([{field: 'title', direction: 'asc'}])
                    .child((familyId) =>
                      S.documentList()
                        .title('Products')
                        .schemaType('product')
                        .filter('_type == "product" && familyRef._ref == $familyId')
                        .params({familyId})
                        .defaultOrdering([{field: 'title', direction: 'asc'}])
                    )
                ),

              S.listItem()
                .title('By Designer')
                .icon(UserIcon)
                .child(
                  S.documentTypeList('designer')
                    .title('Products by Designer')
                    .defaultOrdering([{field: 'name', direction: 'asc'}])
                    .child((designerId) =>
                      S.documentList()
                        .title('Products')
                        .schemaType('product')
                        .filter('_type == "product" && designerRef._ref == $designerId')
                        .params({designerId})
                        .defaultOrdering([{field: 'title', direction: 'asc'}])
                    )
                ),

              S.divider(),

              S.listItem()
                .title('Featured Highlights')
                .icon(StarIcon)
                .child(
                  S.documentList()
                    .title('Featured Highlights (Homepage)')
                    .schemaType('product')
                    .filter('_type == "product" && isFeatured == true')
                    .defaultOrdering([{field: '_updatedAt', direction: 'desc'}])
                ),

              S.listItem()
                .title("What's New")
                .icon(SparklesIcon)
                .child(
                  S.documentList()
                    .title("What's New")
                    .schemaType('product')
                    .filter('_type == "product" && isNewArrival == true')
                    .defaultOrdering([{field: 'title', direction: 'asc'}])
                ),

              S.listItem()
                .title('Ready to Ship')
                .icon(RocketIcon)
                .child(
                  S.documentList()
                    .title('Ready to Ship')
                    .schemaType('product')
                    .filter(
                      '_type == "product" && ("Ready to Ship" in features || "Ready to Ship" in categories || "Ready to Ship" in tags)'
                    )
                    .defaultOrdering([{field: 'title', direction: 'asc'}])
                ),

              S.listItem()
                .title('Missing Main Image')
                .icon(WarningOutlineIcon)
                .child(
                  S.documentList()
                    .title('Missing Main Image (QA)')
                    .schemaType('product')
                    .filter('_type == "product" && !defined(mainImage.asset)')
                    .defaultOrdering([{field: 'title', direction: 'asc'}])
                ),
            ])
        ),

      S.divider(),

      // ── Taxonomy Management ──────────────────────────────
      S.listItem()
        .title('Product Categories')
        .icon(FolderIcon)
        .child(
          S.documentTypeList('productCategory')
            .title('Product Categories')
            .defaultOrdering([{field: 'order', direction: 'asc'}])
        ),

      S.listItem()
        .title('Collections')
        .icon(TagsIcon)
        .child(
          S.documentTypeList('family')
            .title('Collections')
            .defaultOrdering([{field: 'title', direction: 'asc'}])
        ),

      S.listItem()
        .title('Designers')
        .icon(UserIcon)
        .child(
          S.documentTypeList('designer')
            .title('Designers')
            .defaultOrdering([{field: 'name', direction: 'asc'}])
        ),

      S.divider(),

      // ── Editorial / Blog ─────────────────────────────────
      S.listItem()
        .title('Blog Posts')
        .icon(DocumentTextIcon)
        .child(
          S.documentTypeList('post')
            .title('Blog Posts')
            .defaultOrdering([{field: 'publishedAt', direction: 'desc'}])
        ),

      S.listItem()
        .title('Authors')
        .icon(UsersIcon)
        .child(S.documentTypeList('author').title('Authors')),

      // Include any future unregistered schema types automatically
      ...S.documentTypeListItems().filter((item) => !HIDDEN_TYPES.has(item.getId() || '')),
    ])
