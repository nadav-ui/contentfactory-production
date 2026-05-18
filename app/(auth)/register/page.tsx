"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { register } from "../actions";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/useLang";

export default function RegisterPage() {
  const [loading, setLoading] = useState(false);
  const { lang, setLang } = useLang();
  const tr = t[lang];
  const next = useSearchParams().get("next") ?? "";

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    const result = await register(formData);
    if (result?.error) {
      toast.error(result.error);
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/40 p-4" dir={lang === "he" ? "rtl" : "ltr"}>
      <div className="absolute top-4 right-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setLang(lang === "he" ? "en" : "he")}
        >
          {lang === "he" ? "EN" : "עב"}
        </Button>
      </div>

      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">{tr.appName}</CardTitle>
          <CardDescription>{tr.registerTitle}</CardDescription>
        </CardHeader>
        <CardContent>
          <form action={handleSubmit} className="space-y-4">
            {next && <input type="hidden" name="next" value={next} />}
            <div className="space-y-2">
              <Label htmlFor="fullName">{tr.fullName}</Label>
              <Input id="fullName" name="fullName" type="text" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">{tr.email}</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder={tr.emailPlaceholder}
                required
                dir="ltr"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">{tr.password}</Label>
              <Input
                id="password"
                name="password"
                type="password"
                minLength={6}
                required
                dir="ltr"
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? tr.registerLoading : tr.registerBtn}
            </Button>
          </form>
          <p className="text-center text-sm text-muted-foreground mt-4">
            {tr.hasAccount}{" "}
            <Link href="/login" className="text-primary underline">
              {tr.loginLink}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
