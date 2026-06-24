import { defineConfig } from 'vitepress'

export default defineConfig({
  title: "Olympus Native Host",
  description: "High-fidelity spatial orchestration theater for PAI swarm networks.",
  themeConfig: {
    nav: [
      { text: 'Home', link: '/' },
      { text: 'Guide', link: '/guide' },
      { text: 'Architecture', link: '/architecture' },
      { text: 'Verification', link: '/verification' }
    ],
    sidebar: [
      {
        text: 'Introduction',
        items: [
          { text: 'Getting Started', link: '/guide' },
          { text: 'System Architecture', link: '/architecture' },
          { text: 'Verification & Safety', link: '/verification' }
        ]
      }
    ],
    socialLinks: [
      { icon: 'github', link: 'https://github.com/lovelogic/olympus-native-host' }
    ]
  }
})
