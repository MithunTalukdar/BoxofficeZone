import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const metadata = {
  title: "Troubleshooting Video, Audio & File Embeds | BoxOfficeZone",
  description:
    "Step-by-step instructions for embedding Vimeo, YouTube, Wistia, SoundCloud, Audiomack, Bandcamp, Google Drive, Dropbox, OneDrive links and direct uploads on BoxOfficeZone.",
};

type ProviderGuide = {
  name: string;
  url: string;
  urlLabel: string;
  intro: string;
  stepsHeading: string;
  steps: string[];
  notes: string[];
};

const VIDEO_PROVIDERS: ProviderGuide[] = [
  {
    name: "Vimeo",
    url: "https://help.vimeo.com/",
    urlLabel: "Vimeo Help",
    intro:
      "If you are linking a video through Vimeo, make sure your video settings allow embedding. This enables your video player to appear directly within BoxOfficeZone while maintaining the privacy settings supported by Vimeo.",
    stepsHeading: "To enable embedding:",
    steps: [
      "Log in to your Vimeo account.",
      "Open the video you want to share.",
      "Select Share → Embed.",
      "Open Embed Privacy.",
      'Under "Where Can This Video Be Embedded?", select "Anywhere" or add BoxOfficeZone\'s authorized domain if supported by your Vimeo plan.',
      "Set your video link privacy to Public, Unlisted or Password, according to your requirements.",
      "Copy the complete Vimeo video sharing URL.",
      "Paste the link into the Vimeo video field in your BoxOfficeZone project.",
    ],
    notes: [
      "Make sure embedding is enabled.",
      "Preserve the complete sharing URL, including any privacy-related parameters.",
      "For password-protected videos, provide the required password through the designated secure access field.",
      "If the video player displays an error or a privacy restriction message, review your Vimeo embedding and privacy settings.",
      "Trailers intended for public viewing should have suitable public visibility and embedding permissions.",
    ],
  },
  {
    name: "YouTube",
    url: "https://support.google.com/youtube/",
    urlLabel: "YouTube Help",
    intro:
      "If you are linking a YouTube video, make sure your video visibility is set to Public or Unlisted. Private YouTube videos cannot be accessed by ordinary external embedded viewers.",
    stepsHeading: "To enable embedding:",
    steps: [
      "Log in to YouTube Studio.",
      "Select Content.",
      "Choose the video you want to share.",
      "Open the video details.",
      "Select Show More.",
      "Find the License and Distribution or embedding-related settings.",
      "Make sure Allow Embedding is enabled, where available.",
      "Set the video visibility to Public or Unlisted.",
      "Copy the YouTube video URL.",
      "Paste the link into your BoxOfficeZone project.",
    ],
    notes: [
      "Private videos cannot be viewed by festival organizers through a normal embedded player.",
      "Unlisted videos can generally be watched by anyone who has access to the link.",
      "YouTube does not provide Vimeo-style password-protected private screeners through its standard unlisted-video feature.",
      "Some videos may be restricted by age, region, copyright or account permissions.",
    ],
  },
  {
    name: "Wistia",
    url: "https://support.wistia.com/",
    urlLabel: "Wistia Help",
    intro:
      "Wistia provides professional video hosting with customizable embedded players and privacy options.",
    stepsHeading: "To enable embedding:",
    steps: [
      "Log in to your Wistia account.",
      "Upload your film or open the existing video.",
      "Open the video sharing or embed settings.",
      "Configure the privacy and access permissions.",
      "Select the Embed option.",
      "Copy the supported media URL or embed information.",
      "Paste the link into your BoxOfficeZone project.",
    ],
    notes: [
      "Make sure the video is available to the intended viewers.",
      "Configure password protection or domain restrictions where applicable.",
      "If using a restricted embed, allow the BoxOfficeZone domain.",
      "A share link and an embed URL may be different. Use the supported video link format.",
    ],
  },
];

const AUDIO_PROVIDERS: ProviderGuide[] = [
  {
    name: "SoundCloud",
    url: "https://help.soundcloud.com/",
    urlLabel: "SoundCloud Help",
    intro:
      "SoundCloud allows creators to upload and share music tracks, audio recordings and other sound projects.",
    stepsHeading: "To enable embedding:",
    steps: [
      "Log in to your SoundCloud account.",
      "Open the track you want to share.",
      "Select the Share option.",
      "Open the Embed tab.",
      "Review the track's privacy settings.",
      "Ensure that the track is public or that its private sharing link is accessible to the intended reviewers.",
      "Copy the supported track URL.",
      "Paste the link into your BoxOfficeZone Music & Audio field.",
    ],
    notes: [
      "Private tracks require the appropriate secret sharing link.",
      "Make sure the track can be played by the intended reviewers.",
      "Do not use a link that requires an inaccessible account login.",
      "If embedding is disabled or restricted, the player may not display correctly.",
    ],
  },
  {
    name: "Audiomack",
    url: "https://audiomack.com/",
    urlLabel: "Audiomack",
    intro:
      "Audiomack allows independent musicians and creators to share songs, albums and audio projects.",
    stepsHeading: "To enable embedding:",
    steps: [
      "Log in to your Audiomack account.",
      "Open the song or album you want to share.",
      "Locate the Share option.",
      "Copy the supported sharing URL.",
      "Confirm that the content is available to the intended viewers.",
      "Paste the link into your BoxOfficeZone Music & Audio field.",
    ],
    notes: [
      "Make sure the song or album is accessible.",
      "Private links must have the required viewing permissions.",
      "If the audio player does not appear, check whether the content supports external embedding.",
    ],
  },
  {
    name: "Bandcamp",
    url: "https://bandcamp.com/",
    urlLabel: "Bandcamp",
    intro:
      "Bandcamp allows musicians and composers to upload and share individual tracks, albums and soundtracks.",
    stepsHeading: "To enable embedding:",
    steps: [
      "Log in to your Bandcamp account.",
      "Open your artist or album page.",
      "Locate the Share or Embed option.",
      "Copy the supported sharing URL or player embed information.",
      "Check that the track or album is accessible to the intended reviewers.",
      "Paste the link into your BoxOfficeZone Music & Audio field.",
    ],
    notes: [
      "Private or draft releases may have additional access restrictions.",
      "Ensure that the intended festival organizers can access the music.",
      "Public album pages and eligible private streaming links can be used according to their sharing permissions.",
    ],
  },
];

const DOC_PROVIDERS: ProviderGuide[] = [
  {
    name: "Google Drive",
    url: "https://support.google.com/drive/",
    urlLabel: "Google Drive Help",
    intro:
      "Google Drive supports sharing and previewing PDF, DOCX, image and other compatible files.",
    stepsHeading: "To enable sharing:",
    steps: [
      "Log in to your Google Drive account.",
      "Upload your script, document, image or poster.",
      "Right-click the file and select Share.",
      "Under General Access, select the appropriate sharing option.",
      "Select Anyone with the link if you want link-based access, or use restricted access when the BoxOfficeZone integration supports authorized reviewer permissions.",
      "Set the permission to Viewer.",
      "Copy the sharing link.",
      "Paste the link into your BoxOfficeZone project.",
    ],
    notes: [
      "Make sure the reviewer has permission to access the file.",
      "Use Viewer permission instead of Editor permission.",
      "Restricted Google Drive files will not be accessible to reviewers unless they are specifically authorized.",
      "Google Drive previews may require an authenticated Google account depending on the sharing settings.",
    ],
  },
  {
    name: "Dropbox",
    url: "https://help.dropbox.com/",
    urlLabel: "Dropbox Help",
    intro:
      "Dropbox allows creators to share scripts, PDFs, photographs, posters and other project documents.",
    stepsHeading: "To enable sharing:",
    steps: [
      "Log in to your Dropbox account.",
      "Upload your file.",
      "Locate the file and select Share.",
      "Create a sharing link.",
      "Configure the appropriate viewing permissions.",
      "If available under your subscription, enable password protection or link expiry.",
      "Copy the sharing URL.",
      "Paste the link into your BoxOfficeZone project.",
    ],
    notes: [
      "Ensure the link allows the intended reviewers to view the file.",
      "Use view-only permissions.",
      "Password-protected links require the password to be provided securely.",
      "If a preview is unavailable, reviewers may need to open the file externally.",
    ],
  },
  {
    name: "Microsoft OneDrive",
    url: "https://support.microsoft.com/onedrive",
    urlLabel: "OneDrive Help",
    intro:
      "OneDrive supports sharing Word documents, PDFs, images, posters and other project materials.",
    stepsHeading: "To enable sharing:",
    steps: [
      "Log in to your Microsoft OneDrive account.",
      "Upload the required file.",
      "Select the file and click Share.",
      "Configure the link access permissions.",
      "Select viewing permission instead of editing permission.",
      "Copy the sharing URL.",
      "Paste the link into your BoxOfficeZone project.",
    ],
    notes: [
      "Confirm that the link is accessible to the intended reviewers.",
      "Avoid links restricted to your organization unless the reviewers have authorized access.",
      "Password protection and expiry options may depend on your Microsoft subscription.",
    ],
  },
];

const DIRECT_FORMATS = [
  { label: "Music & Audio", formats: ["MP3", "WAV", "AAC", "FLAC", "M4A"] },
  {
    label: "Scripts & Documents",
    formats: ["PDF", "DOC", "DOCX", "FDX", "FOUNTAIN", "TXT", "RTF"],
  },
  { label: "Images & Posters", formats: ["JPG / JPEG", "PNG", "WEBP"] },
  {
    label: "Video",
    formats: ["MP4", "MOV", "Other formats supported by the BoxOfficeZone video upload system"],
  },
];

const PRIVACY_GUIDELINES = [
  "Make sure your video, audio or document link is correct.",
  "Confirm that the content is accessible to the intended festival organizers.",
  "Check that embedding and sharing permissions are enabled wherever required.",
  "Provide passwords only through designated secure access fields.",
  "Enable downloading only if you authorize festivals to download your content.",
  "Do not submit links that require reviewers to purchase or subscribe to access your work.",
  "Make sure your project files are not expired, deleted or removed from the original hosting platform.",
  "Ensure that you have the necessary rights and permissions to share the submitted content.",
];

function ProviderSection({
  id,
  heading,
  intro,
  providers,
}: {
  id: string;
  heading: string;
  intro: string;
  providers: ProviderGuide[];
}) {
  return (
    <section id={id} className="space-y-6 scroll-mt-28">
      <div>
        <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
          {heading}
        </h2>
        <p className="mt-2 text-sm leading-7 text-slate-600 dark:text-slate-300">
          {intro}
        </p>
      </div>

      <div className="space-y-5">
        {providers.map((provider) => (
          <div
            key={provider.name}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-white/5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                {provider.name}
              </h3>
              <a
                href={provider.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold text-violet-700 underline underline-offset-4 hover:text-violet-900 dark:text-violet-300 dark:hover:text-violet-200"
              >
                {provider.urlLabel} ↗
              </a>
            </div>
            <p className="text-sm leading-6 text-slate-700 dark:text-slate-200">
              {provider.intro}
            </p>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                {provider.stepsHeading}
              </p>
              <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-6 text-slate-700 dark:text-slate-200">
                {provider.steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </div>
            <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 p-4 dark:border-amber-500/20 dark:bg-amber-500/10">
              <p className="text-xs font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 mb-1.5">
                Important
              </p>
              <ul className="list-disc space-y-1 pl-5 text-sm leading-6 text-amber-950/90 dark:text-amber-100/90">
                {provider.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function ProjectMediaGuide() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-slate-50 px-4 pb-20 pt-28 text-slate-950 dark:bg-slate-950 dark:text-white">
        <article className="mx-auto max-w-4xl space-y-10">
          <header className="space-y-4">
            <p className="text-xs font-bold uppercase tracking-widest text-violet-700 dark:text-violet-300">
              Creator &amp; Submitter Help
            </p>
            <h1 className="text-3xl font-black tracking-tight sm:text-4xl">
              Troubleshooting Video, Audio &amp; File Embeds
            </h1>
            <p className="text-sm sm:text-base leading-7 text-slate-700 dark:text-slate-300">
              BoxOfficeZone allows creators, photographers, musicians, writers and other creative professionals to share their projects using supported external hosting platforms or direct file uploads. When a supported link is submitted correctly, festival organizers and authorized reviewers can view or listen to the content directly within the BoxOfficeZone platform.
            </p>
            <div className="flex flex-wrap gap-2 pt-2">
              <a
                href="#video-hosting"
                className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:border-violet-400 hover:text-violet-700 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
              >
                1. Video Hosting
              </a>
              <a
                href="#audio-hosting"
                className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:border-violet-400 hover:text-violet-700 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
              >
                2. Music &amp; Audio
              </a>
              <a
                href="#document-hosting"
                className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:border-violet-400 hover:text-violet-700 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
              >
                3. Scripts, Docs &amp; Images
              </a>
              <a
                href="#direct-upload"
                className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:border-violet-400 hover:text-violet-700 dark:border-white/15 dark:bg-white/5 dark:text-slate-200"
              >
                4. Direct Upload Formats
              </a>
            </div>
          </header>

          <ProviderSection
            id="video-hosting"
            heading="1. Video Hosting – Vimeo, YouTube & Wistia"
            intro="If your project or trailer is already hosted on Vimeo, YouTube or Wistia, link it directly to your BoxOfficeZone project. Festival organizers and authorized reviewers will be able to watch it through the embedded player, provided privacy and embedding settings allow access. Embedding a video does not automatically grant download permission — enable downloading separately if needed."
            providers={VIDEO_PROVIDERS}
          />

          <ProviderSection
            id="audio-hosting"
            heading="2. Music & Audio Hosting – SoundCloud, Audiomack & Bandcamp"
            intro="Creators can share original songs, music compositions, background scores, soundtracks, albums, podcasts and other audio projects through supported music hosting platforms. Ensure that the track is accessible to the intended festival organizers and that embedding is permitted."
            providers={AUDIO_PROVIDERS}
          />

          <ProviderSection
            id="document-hosting"
            heading="3. Script, Document, Image & Poster Hosting – Google Drive, Dropbox & OneDrive"
            intro="Creators can submit screenplays, scripts, stories, synopses, treatments, project proposals, photographs, artwork, posters and other supporting documents through supported cloud storage platforms. Make sure sharing permissions allow authorized festival organizers to access the file."
            providers={DOC_PROVIDERS}
          />

          <section
            id="direct-upload"
            className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-white/5 scroll-mt-28"
          >
            <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
              4. Direct File Upload to BoxOfficeZone
            </h2>
            <p className="text-sm leading-7 text-slate-700 dark:text-slate-300">
              Creators who do not wish to use external hosting platforms can upload supported files directly to BoxOfficeZone. Depending on the submission category, the following formats may be accepted:
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {DIRECT_FORMATS.map((group) => (
                <div
                  key={group.label}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-4 dark:border-white/10 dark:bg-slate-900/60"
                >
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-2">
                    {group.label}
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {group.formats.map((fmt) => (
                      <span
                        key={fmt}
                        className="rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 border border-slate-200 dark:bg-white/10 dark:border-white/15 dark:text-slate-100"
                      >
                        {fmt}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs leading-6 text-slate-600 dark:text-slate-400">
              Directly uploaded files are processed and stored using BoxOfficeZone&apos;s designated media storage infrastructure. Authorized festival organizers can access the content through the relevant project page. File size limits, supported formats and storage allowances are subject to BoxOfficeZone&apos;s current upload policy and membership plan.
            </p>
          </section>

          <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-white/5">
            <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
              Important Submission &amp; Privacy Guidelines
            </h2>
            <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-slate-700 dark:text-slate-200">
              {PRIVACY_GUIDELINES.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="text-xs leading-6 text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-white/10 pt-3">
              Please note: BoxOfficeZone cannot guarantee the availability of externally hosted content if the original creator changes its privacy settings, removes the content or disables embedding.
            </p>
          </section>

          <section className="rounded-2xl border border-violet-200 bg-violet-50/70 p-6 dark:border-violet-500/30 dark:bg-violet-500/10 space-y-3">
            <h2 className="text-xl font-black text-slate-900 dark:text-white">
              Need Help?
            </h2>
            <p className="text-sm leading-6 text-slate-700 dark:text-slate-200">
              If your video, music, script, document, image or poster is not displaying correctly on BoxOfficeZone, please check your hosting platform&apos;s sharing and privacy settings first. If the problem continues, contact the BoxOfficeZone Support Team.
            </p>
            <div className="flex flex-wrap items-center gap-4 text-sm font-semibold pt-1">
              <a
                href="mailto:support@boxofficezone.com"
                className="text-violet-800 underline underline-offset-4 dark:text-violet-300"
              >
                support@boxofficezone.com
              </a>
              <Link
                href="/contact"
                className="text-violet-800 underline underline-offset-4 dark:text-violet-300"
              >
                Contact Form →
              </Link>
              <a
                href="https://www.boxofficezone.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              >
                boxofficezone.com
              </a>
            </div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 pt-1">
              BoxOfficeZone – Where Creators Meet Festivals
            </p>
          </section>
        </article>
      </main>
      <Footer />
    </>
  );
}
