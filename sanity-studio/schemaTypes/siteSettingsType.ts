import {CogIcon, HomeIcon, MenuIcon, LinkIcon} from '@sanity/icons'
import {defineType, defineField, defineArrayMember} from 'sanity'

function createNavLinkObject(name: string, options: {includeDropdownToggle?: boolean} = {}) {
  const fields = [
    defineField({
      name: 'label',
      title: 'Label',
      type: 'string',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'url',
      title: 'Link Path or URL',
      type: 'string',
      description: 'Internal path (e.g. /catalog?new=1, /about, /contact) or full URL (https://... or tel:...)',
      validation: (rule) => rule.required(),
    }),
    ...(options.includeDropdownToggle
      ? [
          defineField({
            name: 'hasProductsDropdown',
            title: 'Show Products Mega-Menu Dropdown',
            type: 'boolean',
            initialValue: false,
            description: 'Enable on the Products item to attach the multi-column Products dropdown.',
          }),
        ]
      : []),
    defineField({
      name: 'enabled',
      title: 'Visible on Site',
      type: 'boolean',
      initialValue: true,
      description: 'Turn off to temporarily hide this link without deleting it.',
    }),
  ]

  return defineArrayMember({
    type: 'object',
    name,
    icon: LinkIcon,
    fields,
    preview: {
      select: {
        title: 'label',
        url: 'url',
        enabled: 'enabled',
        hasDropdown: 'hasProductsDropdown',
      },
      prepare({title, url, enabled, hasDropdown}) {
        const flags = [
          hasDropdown ? 'Dropdown' : null,
          enabled === false ? 'Hidden' : null,
        ].filter(Boolean)
        return {
          title: enabled === false ? `${title} (Hidden)` : title,
          subtitle: [url, ...flags].filter(Boolean).join(' • '),
        }
      },
    },
  })
}

export const siteSettingsType = defineType({
  name: 'siteSettings',
  title: 'Homepage & Site Settings',
  type: 'document',
  icon: CogIcon,
  groups: [
    {name: 'navigation', title: 'Global Navigation', icon: MenuIcon, default: true},
    {name: 'homepage', title: 'Homepage', icon: HomeIcon},
    {name: 'general', title: 'General & Contact', icon: CogIcon},
  ],
  fields: [
    // ── Global Navigation ───────────────────────────────────
    defineField({
      name: 'headerLinks',
      title: 'Header Top-Bar Links',
      type: 'array',
      group: 'navigation',
      description: 'Drag to reorder, rename, add, or toggle visibility of links in the global top navigation bar.',
      of: [createNavLinkObject('headerNavLink', {includeDropdownToggle: true})],
    }),
    defineField({
      name: 'dropdownCategories',
      title: 'Products Dropdown & Footer Categories',
      type: 'array',
      group: 'navigation',
      description: 'Ordered list of Product Categories shown in the Products dropdown and Footer Products column.',
      of: [defineArrayMember({type: 'reference', to: [{type: 'productCategory'}]})],
    }),
    defineField({
      name: 'dropdownCollections',
      title: 'Products Dropdown — Featured Collections',
      type: 'array',
      group: 'navigation',
      description: 'Pick and drag-reorder which Collections appear in the middle column of the Products dropdown.',
      of: [defineArrayMember({type: 'reference', to: [{type: 'family'}]})],
    }),
    defineField({
      name: 'dropdownResourceLinks',
      title: 'Products Dropdown — Resource Links',
      type: 'array',
      group: 'navigation',
      description: 'Links shown in the right-hand Resources column of the Products dropdown.',
      of: [createNavLinkObject('dropdownResourceLink')],
    }),
    defineField({
      name: 'footerResourceLinks',
      title: 'Footer — Resources Column',
      type: 'array',
      group: 'navigation',
      description: 'Links shown under "Resources" in the global site footer.',
      of: [createNavLinkObject('footerResourceLink')],
    }),
    defineField({
      name: 'footerCompanyLinks',
      title: 'Footer — Company Column',
      type: 'array',
      group: 'navigation',
      description: 'Links shown under "Company" in the global site footer.',
      of: [createNavLinkObject('footerCompanyLink')],
    }),

    // ── Homepage ────────────────────────────────────────────
    defineField({
      name: 'heroSlides',
      title: 'Homepage Hero Carousel Slides',
      type: 'array',
      group: 'homepage',
      description: 'Drag to reorder slides shown in the Homepage hero banner.',
      of: [
        defineArrayMember({
          type: 'object',
          fields: [
            defineField({
              name: 'title',
              title: 'Collection Title',
              type: 'string',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'designer',
              title: 'Designer Name',
              type: 'string',
            }),
            defineField({
              name: 'familySlug',
              title: 'Collection Slug (link target)',
              type: 'string',
              description: 'e.g. arte, alba, ciao — links slide to /collections/<slug>',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'productSlug',
              title: 'Featured Product Slug (optional)',
              type: 'string',
            }),
            defineField({
              name: 'image',
              title: 'Hero Image (Sanity Upload)',
              type: 'image',
              options: {hotspot: true},
              description: 'Upload a high-res landscape image to override the default slide image.',
            }),
            defineField({
              name: 'imageUrl',
              title: 'Default Slide Image Path / URL',
              type: 'string',
              description: 'Used when no Sanity Hero Image is uploaded (e.g. /assets/migrated/...).',
            }),
            defineField({
              name: 'thumbUrl',
              title: 'Default Thumbnail Path / URL',
              type: 'string',
            }),
          ],
          preview: {
            select: {
              title: 'title',
              subtitle: 'designer',
              media: 'image',
            },
          },
        }),
      ],
    }),
    defineField({
      name: 'categoryCards',
      title: 'Homepage Category Cards',
      type: 'array',
      group: 'homepage',
      description: 'Customize order, subtitles, or cover images for the 6 Homepage "Products by Category" cards.',
      of: [
        defineArrayMember({
          type: 'object',
          fields: [
            defineField({
              name: 'category',
              title: 'Product Category',
              type: 'reference',
              to: [{type: 'productCategory'}],
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'subtitle',
              title: 'Card Link Subtitle',
              type: 'string',
              description: 'e.g. Explore Guest Seating',
            }),
            defineField({
              name: 'image',
              title: 'Custom Cover Image (Sanity Upload)',
              type: 'image',
              options: {hotspot: true},
            }),
            defineField({
              name: 'imageUrl',
              title: 'Fallback Cover Image URL',
              type: 'url',
            }),
          ],
          preview: {
            select: {
              title: 'category.title',
              subtitle: 'subtitle',
              media: 'image',
            },
          },
        }),
      ],
    }),

    // ── General & Contact ───────────────────────────────────
    defineField({
      name: 'siteTitle',
      title: 'Site Title',
      type: 'string',
      group: 'general',
      initialValue: 'Aceray',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'paymentUrl',
      title: 'Online Payment Portal URL',
      type: 'url',
      group: 'general',
      initialValue: 'https://aceray-llc.mypaymentnow.com/pay/2027',
    }),
    defineField({
      name: 'contactEmail',
      title: 'Contact Email',
      type: 'string',
      group: 'general',
      initialValue: 'info@aceray.com',
    }),
    defineField({
      name: 'contactPhone',
      title: 'Contact Phone',
      type: 'string',
      group: 'general',
      initialValue: '303 733 3404',
    }),
    defineField({
      name: 'officeAddress',
      title: 'Corporate Office Address',
      type: 'string',
      group: 'general',
      initialValue: '4465 Kipling St., Suite 202, Wheat Ridge, CO 80033',
    }),
  ],
  preview: {
    prepare() {
      return {
        title: 'Homepage & Site Settings',
        subtitle: 'Global navigation, hero carousel, category cards & contact info',
      }
    },
  },
})
