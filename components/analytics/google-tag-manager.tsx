import Script from "next/script";

/**
 * Google Tag Manager's standard container snippet. It loads after hydration
 * (afterInteractive), so it never delays the first paint or LCP.
 *
 * Client-side navigations do not reload the page: in GTM, fire page-view tags on the
 * "History Change" trigger too (GA4's enhanced measurement already does this).
 */
export function GoogleTagManager({ id }: { id: string }) {
  return (
    <Script id="gtm" strategy="afterInteractive">
      {`(function(w,d,s,l,i){w[l]=w[l]||[];w.gtag=w.gtag||function(){w[l].push(arguments)};w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s);j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',${JSON.stringify(id)});`}
    </Script>
  );
}
