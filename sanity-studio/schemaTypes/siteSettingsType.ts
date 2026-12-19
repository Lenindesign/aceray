import {CogIcon} from '@sanity/icons'
import {defineType, defineField, defineArrayMember} from 'sanity'

export const siteSettingsType = defineType({
  name: 'siteSettings',
  title: 'Homepage & Site Settings',
  type: 'document',
  icon: CogIcon,
  fields: [
    defineField({
      name: 'siteTitle',
      title: 'Site Title',
      type: 'string',
      initialValue: 'Aceray',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'heroSlides',
      title: 'Homepage Hero Carousel Slides',
      type: 'array',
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
    defineField({
      name: 'paymentUrl',
      title: 'Online Payment Portal URL',
      type: 'url',
      initialValue: 'https://aceray-llc.mypaymentnow.com/pay/2027',
    }),
    defineField({
      name: 'contactEmail',
      title: 'Contact Email',
      type: 'string',
      initialValue: 'info@aceray.com',
    }),
    defineField({
      name: 'contactPhone',
      title: 'Contact Phone',
      type: 'string',
      initialValue: '303 733 3404',
    }),
    defineField({
      name: 'officeAddress',
      title: 'Corporate Office Address',
      type: 'string',
      initialValue: '4465 Kipling St., Suite 202, Wheat Ridge, CO 80033',
    }),
  ],
  preview: {
    prepare() {
      return {
        title: 'Homepage & Site Settings',
        subtitle: 'Hero carousel, category cards, contact & payment info',
      }
    },
  },
})
