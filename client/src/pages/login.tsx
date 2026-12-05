import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Link, useLocation } from "wouter";
import { ArrowLeft, Sparkles } from "lucide-react";

const loginSchema = z.object({
  email: z.string().email("Please enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function Login() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const loginMutation = useMutation({
    mutationFn: async (data: LoginForm) => {
      return apiRequest("POST", "/api/auth/login", data);
    },
    onSuccess: () => {
      toast({
        title: "Welcome back!",
        description: "You've successfully signed in.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/auth/user"] });
      setLocation("/");
    },
    onError: (error: any) => {
      toast({
        title: "Sign in failed",
        description: error.message || "Please check your email and password.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: LoginForm) => {
    loginMutation.mutate(data);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-cream via-soft-yellow to-warm-orange-light flex items-center justify-center p-4 relative overflow-hidden">
      {/* Decorative gradient blobs */}
      <div className="absolute top-0 -right-32 w-96 h-96 bg-sunset-gradient rounded-full blur-3xl opacity-30 pointer-events-none" />
      <div className="absolute bottom-0 -left-32 w-96 h-96 bg-cream rounded-full blur-3xl opacity-50 pointer-events-none" />

      <div className="relative w-full max-w-md">
        <Link href="/">
          <a className="inline-flex items-center gap-2 text-[13px] text-warm-brown/70 hover:text-golden-dark mb-6 transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Back to home
          </a>
        </Link>

        <Card className="bg-white rounded-3xl shadow-warm-lg border border-black/[0.04] overflow-hidden">
          <CardHeader className="text-center pb-2 pt-8">
            <div className="w-14 h-14 bg-golden-gradient rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-warm-lg">
              <Sparkles className="text-white w-7 h-7" />
            </div>
            <CardTitle className="text-3xl font-extrabold text-warm-brown tracking-tight">
              Welcome back
            </CardTitle>
            <CardDescription className="text-warm-brown/60 text-[14px]">
              Sign in to access your Harmonia account
            </CardDescription>
          </CardHeader>
          <CardContent className="p-8 pt-6">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div className="space-y-1.5">
                <Label htmlFor="email" className="text-[13px] font-semibold text-warm-brown">
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  {...register("email")}
                  disabled={loginMutation.isPending}
                  className="h-11 rounded-xl border-cream focus:border-golden focus:ring-golden/20"
                />
                {errors.email && (
                  <p className="text-[12px] text-destructive">{errors.email.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password" className="text-[13px] font-semibold text-warm-brown">
                  Password
                </Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  {...register("password")}
                  disabled={loginMutation.isPending}
                  className="h-11 rounded-xl border-cream focus:border-golden focus:ring-golden/20"
                />
                {errors.password && (
                  <p className="text-[12px] text-destructive">{errors.password.message}</p>
                )}
              </div>

              <Button
                type="submit"
                disabled={loginMutation.isPending}
                className="w-full bg-golden-gradient hover:opacity-95 text-white h-11 rounded-full text-[14px] font-semibold shadow-warm btn-press"
              >
                {loginMutation.isPending ? "Signing in..." : "Sign In"}
              </Button>
            </form>

            <div className="mt-8 pt-6 border-t border-cream/60 text-center">
              <p className="text-[14px] text-warm-brown/70">
                Don&apos;t have an account?{" "}
                <Link href="/signup">
                  <a className="text-golden font-semibold hover:text-golden-dark transition-colors">
                    Sign up
                  </a>
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
