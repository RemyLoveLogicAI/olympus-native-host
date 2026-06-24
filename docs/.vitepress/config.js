/* global module */
module.exports = {
  title: 'Olympus Native Host',
  description: 'High-fidelity spatial orchestration theater for Personal AI swarm networks.',
  themeConfig: {
    logo: '/logo.png',
    nav: [
      { text: 'Guide', link: '/guide' },
      { text: 'Architecture', link: '/architecture' },
      { text: 'NPM Registry', link: 'https://www.npmjs.com/package/@lovelogicai/native-host' }
    ],
    sidebar: [
      {
        text: 'Introduction',
        items: [
          { text: 'What is Olympus?', link: '/' },
          { text: 'Getting Started', link: '/guide' }
        ]
      },
      {
        text: 'Development',
        items: [
          { text: 'Architecture Spec', link: '/architecture' },
          { text: 'Verification Protocol', link: '/verification' }
        ]
      }
    ],
    socialLinks: [
      { icon: 'github', link: 'https://github.com/RemyLoveLogicAI/olympus-native-host' }
    ],
    footer: {
      message: 'Released under the Apache 2.0 License.',
      copyright: 'Copyright © 2026 Lovelogic & Contributors'
    }
  }
}
