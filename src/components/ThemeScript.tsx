
import { accountEntry } from "@/lib/workspace-theme";

export default function ThemeScript({ signedIn }: { signedIn: boolean }) {
  return (
    <script
      id="theme-initializer"
      dangerouslySetInnerHTML={{
        __html: `(function(){
          var t=document.cookie.match(/(?:^|; )theme=(dark|light)(?:;|$)/)?.[1];
          try{t=localStorage.getItem('theme')||t}catch{}
          var hub=${signedIn} && !${accountEntry}.test(location.pathname);
          document.documentElement.classList.toggle('dark',t==='dark'||(t!=='light'&&(hub||location.pathname==='/creator-dashboard'||matchMedia('(prefers-color-scheme: dark)').matches)));
        })();`,
      }}
    />
  );
}
