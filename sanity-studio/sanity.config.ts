import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {visionTool} from '@sanity/vision'
import {media} from 'sanity-plugin-media'
import {schemaTypes} from './schemaTypes'
import {structure} from './structure'
import {openLiveAction} from './actions/openLiveAction'

const SINGLETON_TYPES = new Set(['siteSettings'])

export default defineConfig({
  name: 'default',
  title: 'Aceray',

  projectId: 'xm9au2qy',
  dataset: 'production',

  plugins: [structureTool({structure}), visionTool(), media()],

  schema: {
    types: schemaTypes,
    templates: (templates) => templates.filter(({schemaType}) => !SINGLETON_TYPES.has(schemaType)),
  },

  document: {
    actions: (prev, context) => {
      const actions = SINGLETON_TYPES.has(context.schemaType)
        ? prev.filter(({action}) => action && !['delete', 'duplicate'].includes(action))
        : prev
      return [...actions, openLiveAction]
    },
  },
})
