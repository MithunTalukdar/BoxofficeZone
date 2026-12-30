"use client";

import { useEffect, useRef } from "react";
import Script from "next/script";

// Browsers never execute <script> tags inserted via innerHTML (a documented
// HTML parsing quirk) — so a raw dangerouslySetInnerHTML of the pasted
// snippet would silently do nothing for the common case (a <script> tag).
// This walks the parsed markup and re-creates each node with
// document.createElement so scripts actually run, same trick every "paste
// your own tracking snippet" CMS field uses under the hood.
function CustomScript({ html }: { html: string }) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !html) return;

    const template = document.createElement("template");
    template.innerHTML = html;

    const nodes = Array.from(template.content.childNodes);
    const inserted: Node[] = [];
    for (const node of nodes) {
      if (node.nodeType === Node.ELEMENT_NODE && (node as Element).tagName === "SCRIPT") {
        const oldScript = node as HTMLScriptElement;
        const newScript = document.createElement("script");
        for (const attr of Array.from(oldScript.attributes)) newScript.setAttribute(attr.name, attr.value);
        newScript.text = oldScript.text;
        container.appendChild(newScript);
        inserted.push(newScript);
      } else {
        const clone = node.cloneNode(true);
        container.appendChild(clone);
        inserted.push(clone);
      }
    }

    return () => {
      for (const node of inserted) node.parentNode?.removeChild(node);
    };
  }, [html]);

  return <div ref={containerRef} />;
}

/**
 * Renders a festival's or creator's connected marketing tags (the
 * "Tracking Integrations" panel in the organizer/creator dashboard —
 * OrgIntegrationPanel.tsx / IntegrationPanel.tsx) on their public page.
 * Each prop is the raw value the owner entered — undefined/empty means
 * that tag isn't connected and nothing renders for it.
 *
 * customTrackingScript is arbitrary HTML/JS the owner typed themselves for
 * their own page — same trust model as a CMS "custom code" field (only the
 * page's own owner can set it), so it's injected verbatim.
 */
export default function TrackingScripts({
  ga4MeasurementId,
  metaPixelId,
  googleAdsId,
  customTrackingScript,
}: {
  ga4MeasurementId?: string | null;
  metaPixelId?: string | null;
  googleAdsId?: string | null;
  customTrackingScript?: string | null;
}) {
  const gtagIds = [ga4MeasurementId, googleAdsId].filter((id): id is string => !!id);

  return (
    <>
      {gtagIds.length > 0 && (
        <>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${gtagIds[0]}`} strategy="afterInteractive" />
          <Script id="gtag-init" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              ${gtagIds.map((id) => `gtag('config', '${id}');`).join("\n")}`}
          </Script>
        </>
      )}
      {metaPixelId && (
        <Script id="meta-pixel-init" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${metaPixelId}');
            fbq('track', 'PageView');`}
        </Script>
      )}
      {customTrackingScript && <CustomScript html={customTrackingScript} />}
    </>
  );
}
