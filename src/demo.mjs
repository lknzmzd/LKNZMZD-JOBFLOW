import { blank, prepare } from './core.mjs';
export const dateKey = (d) =>
  [
    d.getFullYear(),
    String(1 + d.getMonth()).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
export function example() {
  const cv =
    'Sample CV · Product Designer\n6 years of experience designing digital products for teams in Europe.\n\nProduct design, Figma, FigJam, design systems, prototyping, wireframing, user research, usability testing, visual design, interaction design, accessibility and A/B testing.\n\nI collaborate across UX and UI teams. I use HTML, CSS, Jira, Notion and Adobe Illustrator in daily work. I coach junior designers through mentoring and share results in English.';
  const rows = [
    [
      'Linear',
      'Senior Product Designer',
      'San Francisco, CA',
      'Remote',
      'Saved',
      0,
      'Product design, Figma, design systems, prototyping, interaction design and user research. Minimum 5 years of experience. Motion design preferred.',
      'Help engineering teams plan and build software.',
      '$155k – $195k',
    ],
    [
      'Notion',
      'Product Designer',
      'New York, NY',
      'Hybrid',
      'Saved',
      1,
      'Figma, UI, UX, prototyping, user research, design systems, communication and Framer.',
      'Make collaborative workspaces easier to navigate.',
      '$135k – $180k',
    ],
    [
      'Spotify',
      'UX Designer',
      'Stockholm, SE',
      'On-site',
      'Saved',
      2,
      'Figma, interaction design, accessibility, prototyping, user research, communication and data analysis.',
      'Design listening experiences across devices.',
      '',
    ],
    [
      'Figma',
      'Product Designer',
      'San Francisco, CA',
      'Hybrid',
      'Applied',
      1,
      'Figma, FigJam, prototyping, design systems, user research, UX, UI, mentoring, accessibility and leadership.',
      'Build collaborative tools for creative teams.',
      '$154k – $222k',
    ],
    [
      'Stripe',
      'UX/UI Designer',
      'Dublin, IE',
      'Remote',
      'Applied',
      3,
      'Figma, user research, UX, UI, design systems, HTML, CSS, JavaScript and stakeholder management.',
      'Simplify the experience of accepting online payments.',
      '€90k – €125k',
    ],
    [
      'Vercel',
      'Design Engineer',
      'New York, NY',
      'Remote',
      'Applied',
      5,
      'Figma, visual design, CSS, HTML, React and TypeScript.',
      'Build precise, accessible interfaces for developers.',
      '',
    ],
    [
      'Airbnb',
      'Senior UX Designer',
      'San Francisco, CA',
      'Hybrid',
      'Interview',
      4,
      'User research, wireframing, prototyping, interaction design, accessibility and Figma. A/B testing and data analysis preferred.',
      'Help guests discover their next destination.',
      '$170k – $215k',
      1,
      'Portfolio review',
    ],
    [
      'Dropbox',
      'Product Designer',
      'Seattle, WA',
      'Remote',
      'Interview',
      7,
      'Figma, prototyping, UI, UX and leadership.',
      'Design a better way for distributed teams to share files.',
      '$146k – $186k',
      3,
      'Team interview',
    ],
    [
      'Slack',
      'Product Designer',
      'New York, NY',
      'Hybrid',
      'Offer',
      9,
      'Figma, UX, UI, prototyping, accessibility, interaction design, visual design, design systems, A/B testing, user research, communication and FigJam.',
      'Improve everyday communication for teams of all sizes.',
      '$165k – $190k',
      5,
      'Respond to offer',
    ],
  ];
  const day = (n) => {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d;
  };
  const jobs = rows.map(
    ([company, title, location, mode, stage, age, requirements, intro, salary, delay, event]) => {
      const path = ['Saved', 'Applied', 'Interview', 'Offer'];
      let j;
      for (const step of path.slice(0, path.indexOf(stage) + 1)) {
        const days = -age - 2 * (path.indexOf(stage) - path.indexOf(step));
        j = prepare(
          {
            ...blank(),
            company,
            title,
            location,
            mode,
            stage: step,
            salary,
            description: intro + '\n\nRequirements\n' + requirements,
            next: delay ? dateKey(day(delay)) : '',
            event: event || '',
          },
          j,
          day(days).toISOString(),
        );
      }
      return j;
    },
  );
  return { jobs, cv, rev: 0 };
}
