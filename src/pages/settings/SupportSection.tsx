import { Coffee, Heart } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui";
import { openLink } from "@/lib";

/** Optional ways to support the project (the same as .github/FUNDING.yml); nothing in the app
 *  depends on them. */
const LINKS = [
  { name: "GitHub Sponsors", url: "https://github.com/sponsors/PabloVSouza", icon: Heart },
  { name: "Buy Me a Coffee", url: "https://buymeacoffee.com/macboybr", icon: Coffee },
];

export function SupportSection() {
  const { t } = useTranslation();
  return (
    <section className="space-y-3">
      <h2 className="font-display text-lg font-semibold">{t("support.title")}</h2>
      <p className="text-sm text-muted-foreground">{t("support.text")}</p>
      <div className="flex flex-wrap gap-2">
        {LINKS.map(({ name, url, icon: Icon }) => (
          <Button key={name} variant="secondary" onClick={() => void openLink(url)}>
            <Icon /> {name}
          </Button>
        ))}
      </div>
    </section>
  );
}
