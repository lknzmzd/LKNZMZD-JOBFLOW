import React from 'react';
export const mark =
  '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="17" fill="#335ff5"/><path d="M10 28L53 12 38 54l-9-17-19-9Z" fill="#fff"/><path d="m29 37 24-25-30 22 2 13Z" fill="#a2c6ff"/><path d="m25 47 4-10 3 6Z" fill="#dbe8ff"/></svg>';
export function Brand() {
  return (
    <span className="brand">
      <span dangerouslySetInnerHTML={{ __html: mark }} />
      JobFlow
    </span>
  );
}
export function Flight() {
  return (
    <svg className="flight" viewBox="0 0 360 96" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="tail">
          <stop stopColor="#dfe9ff" stopOpacity=".1" />
          <stop offset="1" stopColor="#6993fb" />
        </linearGradient>
      </defs>
      <path
        d="M4 57C49 35 103 104 154 66C194 36 148 15 139 41C127 79 208 95 277 42"
        stroke="url(#tail)"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeDasharray="5 6"
      />
      <g transform="translate(269 7) rotate(6 28 23)">
        <path d="M1 24 55 0 40 52 26 34Z" fill="#86acff" />
        <path d="M1 24 55 0 17 30Z" fill="#aec8ff" />
        <path d="M17 30 55 0 24 33 20 46Z" fill="#4579ef" />
        <path d="M20 46 24 33 29 38Z" fill="#6897ff" />
      </g>
      <path
        d="m243 16 1.8 5.2L250 23l-5.2 1.8L243 30l-1.8-5.2L236 23l5.2-1.8ZM333 44l1.5 4.5L339 50l-4.5 1.5L333 56l-1.5-4.5L327 50l4.5-1.5Z"
        fill="#c0d5ff"
      />
    </svg>
  );
}
const logos = {
  Linear: (
    <>
      <defs>
        <clipPath id="linear">
          <circle cx="18" cy="18" r="16" />
        </clipPath>
      </defs>
      <g clipPath="url(#linear)">
        <rect width="36" height="36" fill="#6169e8" />
        <path d="m-2 2 36 36m-37-29 31 31M-3 15l24 24M-3 21l18 18" stroke="white" strokeWidth="1.9" />
      </g>
    </>
  ),
  Notion: (
    <>
      <path
        d="M4 4.8 25 3l7 5.4v22.4L10 33l-6-6Z"
        fill="white"
        stroke="#131417"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="m4 5 6.5 5L32 8.5M10 10v22" stroke="black" strokeWidth="2" fill="none" />
      <path d="m14 14 5-.4L26 24v-9l-2-.4v-1.3l5-.5v1.4l-1 .6v13l-3.1.4-7.5-11.1v10.1l1.9.4v1.2l-5.3.5v-1.4l1.5-.6V15.8l-1.5-.3Z" />
    </>
  ),
  Figma: (
    <g transform="translate(7 1)">
      <path d="M11 0H5.5a5.5 5.5 0 0 0 0 11H11Z" fill="#f24e1e" />
      <path d="M11 0h5.5a5.5 5.5 0 0 1 0 11H11Z" fill="#ff7262" />
      <path d="M11 11H5.5a5.5 5.5 0 0 0 0 11H11Z" fill="#a259ff" />
      <circle cx="16.5" cy="16.5" r="5.5" fill="#1abcfe" />
      <path d="M11 22H5.5A5.5 5.5 0 1 0 11 27.5Z" fill="#0acf83" />
    </g>
  ),
  Stripe: (
    <>
      <rect x="1" y="1" width="34" height="34" rx="9" fill="#675bff" />
      <path
        d="M25 9.5V15c-3.3-1.8-8.6-2.7-8.6-.5 0 2.6 9.5 1.3 9.5 8.3 0 6.5-7.3 8-15.3 5.3v-5.7c4.2 2.2 9.1 3.2 9.1.8 0-2.7-9.4-1.7-9.4-8.3C10.3 9 17 6.8 25 9.5"
        fill="white"
      />
    </>
  ),
  Airbnb: (
    <path
      d="M18 26C14 22 12 19 14 16a5 5 0 0 1 8 0c2 3 0 6-4 10s-8 9-12 5c-3-3-1-8 1-12l6-13c2-5 8-5 10 0l6 13c2 4 4 9 1 12-4 4-8-1-12-5Z"
      fill="none"
      stroke="#fe5863"
      strokeWidth="2.7"
    />
  ),
  Slack: (
    <>
      {['#36c5f0', '#2eb67d', '#ecb22e', '#e01e5a'].map((c, i) => (
        <g key={c} transform={'rotate(' + 90 * i + ' 18 18)'} fill={c}>
          <rect x="1.5" y="9.5" width="15" height="7" rx="3.5" />
          <path d="M16.5 8H13a3.5 3.5 0 1 1 3.5-3.5Z" />
        </g>
      ))}
    </>
  ),
  Dropbox: (
    <g fill="#0864f9">
      <path d="m1 9 8.5-6L18 9l-8.5 6Zm17 0 8.5-6L35 9l-8.5 6ZM1 21l8.5-6 8.5 6-8.5 6Zm17 0 8.5-6 8.5 6-8.5 6Zm-8.5 7 8.5-6 8.5 6-8.5 6Z" />
    </g>
  ),
  Spotify: (
    <>
      <circle cx="18" cy="18" r="16.7" fill="#1ed760" />
      <path
        d="M7.5 13q11-4 21 1.6M9 18q10-3.5 18 1.5M10.5 23q8-2.5 15 1.2"
        stroke="#14271c"
        fill="none"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
    </>
  ),
  Vercel: <path d="M18 3 35 32H1Z" fill="#121316" />,
};
export function Logo({ name }) {
  return Object.hasOwn(logos, name) ? (
    <svg className="logo" viewBox="0 0 36 36" aria-hidden="true">
      {logos[name]}
    </svg>
  ) : (
    <span className="initial" style={{ '--h': ((name.charCodeAt(0) || 1) * 23) % 360 }}>
      {name.trim().slice(0, 1).toUpperCase() || '?'}
    </span>
  );
}
