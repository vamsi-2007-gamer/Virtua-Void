import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft } from "lucide-react";
import heroBg from "@/assets/hero-bg.jpg";

const emailSchema = z.string().trim().email("Enter a valid email").max(255);
const passwordSchema = z.string().min(6, "At least 6 characters").max(72);
const phoneSchema = z.string().trim().regex(/^\+[1-9]\d{6,14}$/, "Use international format like +14155551234");

const Auth = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = "Sign in — VIRTUA VOID";
    if (user) navigate("/", { replace: true });
  }, [user, navigate]);

  const onEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    const ev = emailSchema.safeParse(email);
    const pv = passwordSchema.safeParse(password);
    if (!ev.success) return toast.error(ev.error.issues[0].message);
    if (!pv.success) return toast.error(pv.error.issues[0].message);
    setBusy(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email: ev.data,
          password: pv.data,
          options: { emailRedirectTo: `${window.location.origin}/` },
        });
        if (error) throw error;
        toast.success("Account created. Check your inbox if confirmation is required.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: ev.data, password: pv.data });
        if (error) throw error;
      }
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setBusy(false);
    }
  };

  const onGoogle = async () => {
    setBusy(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/` },
    });
    if (error) {
      toast.error(error.message + " — Enable Google in Cloud → Users → Auth Settings.");
      setBusy(false);
    }
  };

  const onSendOtp = async () => {
    const v = phoneSchema.safeParse(phone);
    if (!v.success) return toast.error(v.error.issues[0].message);
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({ phone: v.data });
    setBusy(false);
    if (error) toast.error(error.message + " — Enable Phone provider in Cloud auth settings.");
    else { setOtpSent(true); toast.success("Code sent via SMS"); }
  };

  const onVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.verifyOtp({ phone, token: otp, type: "sms" });
    setBusy(false);
    if (error) toast.error(error.message);
  };

  return (
    <div className="min-h-screen relative grid place-items-center px-4 py-10 overflow-hidden">
      <div className="absolute inset-0 -z-10">
        <img src={heroBg} alt="" width={1920} height={1080} className="h-full w-full object-cover opacity-50" />
        <div className="absolute inset-0 bg-gradient-to-b from-background/60 via-background/80 to-background" />
      </div>
      <div className="absolute inset-0 -z-10 grid-bg opacity-30" />

      <div className="w-full max-w-md">
        <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="h-4 w-4" /> Back to void
        </Link>
        <div className="glass-strong rounded-2xl p-8 shadow-elevated">
          <div className="text-center mb-6">
            <h1 className="font-display font-bold text-3xl">
              {mode === "signin" ? "Welcome back" : "Join the void"}
            </h1>
            <p className="text-sm text-muted-foreground mt-2">Save games, build your library, follow legends.</p>
          </div>

          <Tabs defaultValue="email" className="w-full">
            <TabsList className="grid w-full grid-cols-3 glass">
              <TabsTrigger value="email">Email</TabsTrigger>
              <TabsTrigger value="phone">Phone</TabsTrigger>
              <TabsTrigger value="social">Social</TabsTrigger>
            </TabsList>

            <TabsContent value="email" className="mt-6 space-y-4">
              <form onSubmit={onEmail} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={255} className="glass" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required maxLength={72} className="glass" />
                </div>
                <Button type="submit" disabled={busy} className="w-full bg-gradient-brand text-primary-foreground shadow-glow hover:opacity-90">
                  {busy ? "Loading..." : mode === "signin" ? "Sign in" : "Create account"}
                </Button>
              </form>
              <button onClick={() => setMode(mode === "signin" ? "signup" : "signin")} className="w-full text-sm text-muted-foreground hover:text-foreground transition">
                {mode === "signin" ? "No account? Sign up" : "Have an account? Sign in"}
              </button>
            </TabsContent>

            <TabsContent value="phone" className="mt-6 space-y-4">
              {!otpSent ? (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone (international)</Label>
                    <Input id="phone" type="tel" placeholder="+14155551234" value={phone} onChange={(e) => setPhone(e.target.value)} className="glass" />
                  </div>
                  <Button onClick={onSendOtp} disabled={busy} className="w-full bg-gradient-brand text-primary-foreground shadow-glow hover:opacity-90">
                    {busy ? "Sending..." : "Send verification code"}
                  </Button>
                  <p className="text-xs text-muted-foreground text-center">Requires Phone provider + Twilio setup in Cloud settings.</p>
                </>
              ) : (
                <form onSubmit={onVerifyOtp} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="otp">6-digit code</Label>
                    <Input id="otp" inputMode="numeric" maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value)} className="glass font-mono text-center text-2xl tracking-widest" />
                  </div>
                  <Button type="submit" disabled={busy} className="w-full bg-gradient-brand text-primary-foreground shadow-glow hover:opacity-90">Verify</Button>
                  <button type="button" onClick={() => setOtpSent(false)} className="w-full text-sm text-muted-foreground hover:text-foreground">Use a different number</button>
                </form>
              )}
            </TabsContent>

            <TabsContent value="social" className="mt-6 space-y-3">
              <Button onClick={onGoogle} disabled={busy} variant="outline" className="w-full glass border-border/60 h-11">
                <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24"><path fill="#EA4335" d="M12 11v3.6h5.1c-.2 1.3-1.6 3.9-5.1 3.9-3.1 0-5.6-2.6-5.6-5.7s2.5-5.7 5.6-5.7c1.7 0 2.9.7 3.6 1.4l2.5-2.4C16.5 4.6 14.5 3.6 12 3.6 7.3 3.6 3.5 7.4 3.5 12s3.8 8.4 8.5 8.4c4.9 0 8.2-3.5 8.2-8.3 0-.6-.1-1-.1-1.5H12z"/></svg>
                Continue with Google
              </Button>
              <p className="text-xs text-muted-foreground text-center">Facebook is not supported by Lovable Cloud auth.</p>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
};

export default Auth;
