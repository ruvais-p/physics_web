export function getProfileLinks(profiles: unknown) {
  const profileJson = (profiles || {}) as Record<string, unknown>;
  const socialLinks: Record<string, string> = {};
  const profileKeys: Record<string, string> = {
    google_scholar: 'scholar',
    scopus: 'scopus',
    orcid: 'orcid',
    linkedin: 'linkedin',
    moodle: 'moodle',
    iqac_profile: 'iqac',
    iris: 'iris',
    youtube: 'youtube',
    personal_website: 'website',
  };

  for (const [source, target] of Object.entries(profileKeys)) {
    const value = profileJson[source];
    if (typeof value === 'string') socialLinks[target] = value;
  }
  return {
    socialLinks,
    customProfiles: Array.isArray(profileJson.other) ? profileJson.other : [],
  };
}
