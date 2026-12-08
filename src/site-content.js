export const DEFAULT_SITE_CONTENT = {
  heroTitleFirst: 'Know your rights.',
  heroTitleSecond: 'Own your voice.',
  heroLead: 'Young people face rules at school, at work and online—but those rules are hard to understand. StandUp AI turns them into clear, practical guidance, so you know your rights and what you can do next.',
  missionTitle: 'Understand the rules that shape your life. Know your rights. Decide what to do next.',
  missionRows: [
    { title: 'No more legal jargon', body: 'School rulebooks, first job contracts, and platform terms are written to confuse. We translate them into clear, actionable facts you can actually use.' },
    { title: 'Safe & grounded AI', body: 'Strict safety guardrails and verified legal sources before launch — never guessing when your rights are on the line. Human review on every high-stakes answer.' },
    { title: 'Real civic impact', body: 'Beyond knowing your rights, we help student councils and youth organizers draft petitions, proposals, and community campaigns that get results.' },
  ],
  roadmapIntro: 'We are in pre-launch — assembling our youth team, advisory mentors, and safety framework. Dates are targets, not promises.',
  roadmap: [
    { phase: 'Community & Foundation', milestone: '500 waitlist members. Onboard teen contributors (dev, design, research). Partner with legal & youth-rights mentors to design safety standards.', status: 'In Progress' },
    { phase: 'Closed Alpha', milestone: 'Rights Decoder v1 live for 100 testers. Focus: school rules, digital privacy, youth labor basics. Accuracy reviewed by legal advisors.', status: 'Planned' },
    { phase: 'Public Beta', milestone: 'StandUp Simulator & Civic Toolkit released. Interactive roleplay training + templates for student councils, petitions, local volunteering.', status: 'Planned' },
    { phase: 'Global Launch', milestone: 'Full free release. Multi-region youth rights guides. Partnerships with schools, student unions, NGOs.', status: 'Planned' },
  ],
  contributeTitle: 'Are you a teenager who wants to build this?',
  contributeBody: "We're looking for teen developers, UI/UX designers, researchers, and content creators to shape StandUp AI from day one. Mentors & NGOs welcome too.",
};

export async function readSiteContent(env) {
  if (!env.KV) throw new Error('Site content storage is unavailable');
  const stored = await env.KV.get('site:content');
  if (!stored) return structuredClone(DEFAULT_SITE_CONTENT);
  const content = JSON.parse(stored);
  return { ...structuredClone(DEFAULT_SITE_CONTENT), ...content };
}
