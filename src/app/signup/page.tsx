"use client";

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useFormik } from 'formik';
import * as Yup from 'yup';
import {
  Box,
  Typography,
  TextField,
  Button,
  FormControl,
  InputLabel,
  OutlinedInput,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  useMediaQuery,
  useTheme,
  FormHelperText,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material';
import {
  Visibility,
  VisibilityOff,
  ArrowBack as ArrowBackIcon
} from '@mui/icons-material';
import LockPersonOutlinedIcon from '@mui/icons-material/LockPersonOutlined';
import CloseIcon from '@mui/icons-material/Close';
import api from "@/utils/api";
import { handleSocialLogin, handleDirectOAuth, setAuthCookies } from "@/utils/auth";
import { useToast } from "@/hooks/use-toast";
import AuthLeftPanel from '../components/AuthLeftPanel';

export default function SignupPage() {
  const router = useRouter();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('lg'));
  const { toast } = useToast();

  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showSsoConfigDialog, setShowSsoConfigDialog] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('error') === 'sso_not_configured') {
        setShowSsoConfigDialog(true);
      }
      if (params.get('type') === 'organisation' || params.get('role') === 'organisation') {
        router.replace('/signup/organisation');
      }
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const user = localStorage.getItem('user');
    if (token || user) {
      setAuthCookies(token || undefined);
      router.push('/profile');
    }
  }, [router]);

  const validationSchema = Yup.object({
    name: Yup.string().required('Name is required'),
    email: Yup.string()
      .email('Invalid email address')
      .required('Email is required'),
    password: Yup.string()
      .min(6, 'Password must be at least 6 characters')
      .required('Password is required'),
    confirmPassword: Yup.string()
      .oneOf([Yup.ref('password'), undefined], 'Passwords must match')
      .required('Confirm password is required'),
  });

  const formik = useFormik({
    initialValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
    validationSchema: validationSchema,
    onSubmit: async (values) => {
      setIsLoading(true);
      try {
        const payload = {
          name: values.name.trim(),
          email: values.email.trim(),
          password: values.password,
        };
        const response = await api.post('/auth/signup', payload);
        const { token, user, message } = response.data;
        if (token) {
          localStorage.setItem('token', token);
        }
        if (user) {
          localStorage.setItem('user', JSON.stringify(user));
        }
        setAuthCookies(token);

        toast({
          variant: "success",
          title: "Account Created",
          description: message || "Your account has been created successfully! Welcome to EnviroJunction.",
        });

        setTimeout(() => {
          router.push('/profile');
        }, 500);
      } catch (error: any) {
        console.error('Signup error:', error);
        const errorMessage =
          error.formattedMessage ||
          (Array.isArray(error.response?.data?.message)
            ? error.response.data.message.join(', ')
            : error.response?.data?.message) ||
          error.response?.data?.error ||
          'Registration failed. Please try again.';

        toast({
          variant: "destructive",
          title: "Sign Up Failed",
          description: errorMessage,
        });
      } finally {
        setIsLoading(false);
      }
    },
  });

  // Show react toast if validation fails on form submit attempt
  useEffect(() => {
    if (formik.submitCount > 0 && !formik.isValid) {
      toast({
        variant: "destructive",
        title: "Validation Error",
        description: "Please fill in all required fields correctly.",
      });
    }
  }, [formik.submitCount]);

  const handleSocialClick = async (provider: string) => {
    setIsLoading(true);
    try {
      await handleSocialLogin(provider, {
        email: formik.values.email,
        name: formik.values.name,
        isSignUp: true,
        onSuccess: (msg) => {
          toast({
            variant: "success",
            title: "Sign Up Successful",
            description: msg,
          });
        },
        onError: (msg) => {
          toast({
            variant: "destructive",
            title: "Social Sign Up Failed",
            description: msg,
          });
          setIsLoading(false);
          setShowSsoConfigDialog(true);
        },
      });
    } catch {
      setIsLoading(false);
      setShowSsoConfigDialog(true);
    }
  };

  const handleClickShowPassword = () => setShowPassword((show) => !show);
  const handleClickShowConfirmPassword = () => setShowConfirmPassword((show) => !show);

  const handleMouseDownPassword = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
  };

  const handleMouseUpPassword = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
  };

  return (
    <Box sx={{
      display: 'flex',
      flexDirection: { xs: 'column', lg: 'row' },
      minHeight: '100vh',
      position: 'relative',
      bgcolor: { xs: '#f8faf9', lg: 'white' },
      overflowY: 'auto',
      overflowX: 'hidden',
      justifyContent: { xs: 'center', lg: 'initial' },
      alignItems: { xs: 'center', lg: 'initial' },
      py: { xs: 4, lg: 0 },
      px: { xs: 2, sm: 3, lg: 0 }
    }}>
      <AuthLeftPanel />

      {/* Right Section - White space */}
      <Box sx={{
        flex: 490,
        bgcolor: 'white',
        height: '100%',
        display: { xs: 'none', lg: 'block' }
      }} />

      {/* Centered Form Card */}
      <Paper
        elevation={10}
        sx={{
          position: { xs: 'relative', lg: 'absolute' },
          left: { xs: 'auto', lg: '72%' },
          top: { xs: 'auto', lg: '50%' },
          transform: { xs: 'none', lg: 'translate(-50%, -50%)' },
          width: { xs: '100%', sm: '480px', lg: '540px' },
          maxWidth: '100%',
          p: { xs: 3, sm: 4, lg: 6 },
          borderRadius: { xs: '24px', sm: '32px', lg: '40px' },
          zIndex: 2,
          boxShadow: '0 10px 40px rgba(0,0,0,0.08)',
          border: '1px solid #f0f0f0',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          my: { xs: 'auto', lg: 0 }
        }}
      >
        {/* Mobile Logo */}
        <Box sx={{ display: { xs: 'flex', lg: 'none' }, justifyContent: 'center', mb: 3 }}>
          <Link href="/">
            <img src="/Enviro%20Logo%20Green%20option.svg" alt="EnviroJunction" style={{ height: '36px', width: 'auto' }} />
          </Link>
        </Box>

        {/* Back Button to Sign In */}
        <Box sx={{ mb: 2 }}>
          <Link href="/signin" style={{ textDecoration: 'none', display: 'inline-block' }}>
            <Box
              sx={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 0.8,
                color: '#555',
                fontSize: '0.875rem',
                fontWeight: 600,
                py: 0.6,
                px: 1.4,
                borderRadius: '8px',
                border: '1px solid #e5e7eb',
                bgcolor: '#fafafa',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                '&:hover': {
                  color: '#1e6b52',
                  borderColor: '#1e6b52',
                  bgcolor: '#f0fdf4',
                  boxShadow: '0 2px 6px rgba(30,107,82,0.1)',
                  transform: 'translateX(-2px)'
                }
              }}
            >
              <ArrowBackIcon sx={{ fontSize: 18 }} />
              <span>Back to Sign In</span>
            </Box>
          </Link>
        </Box>

        <Typography
          variant="h4"
          sx={{
            fontFamily: '"Be Vietnam Pro", sans-serif',
            fontWeight: 700,
            fontSize: '28px',
            lineHeight: '40px',
            letterSpacing: '0%',
            mb: 1,
            color: '#1a1a1a'
          }}
        >
          Sign up
        </Typography>

        <form onSubmit={formik.handleSubmit}>
          <Stack spacing={3}>
            <TextField
              fullWidth
              id="name"
              name="name"
              label="Full name"
              variant="outlined"
              value={formik.values.name}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.name && Boolean(formik.errors.name)}
              helperText={formik.touched.name && formik.errors.name}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                  bgcolor: '#f8f9fa',
                  '& fieldset': { borderColor: '#eee' },
                  '&:hover fieldset': { borderColor: '#ccc' },
                  '&.Mui-focused fieldset': { borderColor: '#1e6b52' }
                }
              }}
            />
            <TextField
              fullWidth
              id="email"
              name="email"
              label="Email address"
              variant="outlined"
              value={formik.values.email}
              onChange={formik.handleChange}
              onBlur={formik.handleBlur}
              error={formik.touched.email && Boolean(formik.errors.email)}
              helperText={formik.touched.email && formik.errors.email}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                  bgcolor: '#f8f9fa',
                  '& fieldset': { borderColor: '#eee' },
                  '&:hover fieldset': { borderColor: '#ccc' },
                  '&.Mui-focused fieldset': { borderColor: '#1e6b52' }
                }
              }}
            />
            <FormControl fullWidth variant="outlined"
              error={formik.touched.password && Boolean(formik.errors.password)}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                  bgcolor: '#f8f9fa',
                  '& fieldset': { borderColor: '#eee' },
                  '&:hover fieldset': { borderColor: '#ccc' },
                  '&.Mui-focused fieldset': { borderColor: '#1e6b52' }
                }
              }}>
              <InputLabel htmlFor="password">Password</InputLabel>
              <OutlinedInput
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                value={formik.values.password}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                endAdornment={
                  <InputAdornment position="end">
                    <IconButton
                      aria-label={showPassword ? 'hide the password' : 'display the password'}
                      onClick={handleClickShowPassword}
                      onMouseDown={handleMouseDownPassword}
                      onMouseUp={handleMouseUpPassword}
                      edge="end"
                      sx={{
                        color: '#999',
                        '&:hover': { color: '#1e6b52' },
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      {showPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                }
                label="Password"
              />
              {formik.touched.password && formik.errors.password && (
                <FormHelperText error id="password-error" sx={{ mx: 0 }}>
                  {formik.errors.password}
                </FormHelperText>
              )}
            </FormControl>

            <FormControl fullWidth variant="outlined"
              error={formik.touched.confirmPassword && Boolean(formik.errors.confirmPassword)}
              sx={{
                '& .MuiOutlinedInput-root': {
                  borderRadius: 2,
                  bgcolor: '#f8f9fa',
                  '& fieldset': { borderColor: '#eee' },
                  '&:hover fieldset': { borderColor: '#ccc' },
                  '&.Mui-focused fieldset': { borderColor: '#1e6b52' }
                }
              }}>
              <InputLabel htmlFor="confirmPassword">Confirm Password</InputLabel>
              <OutlinedInput
                id="confirmPassword"
                name="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                value={formik.values.confirmPassword}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                endAdornment={
                  <InputAdornment position="end">
                    <IconButton
                      aria-label={showConfirmPassword ? 'hide the password' : 'display the password'}
                      onClick={handleClickShowConfirmPassword}
                      onMouseDown={handleMouseDownPassword}
                      onMouseUp={handleMouseUpPassword}
                      edge="end"
                      sx={{
                        color: '#999',
                        '&:hover': { color: '#1e6b52' },
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}
                    >
                      {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                    </IconButton>
                  </InputAdornment>
                }
                label="Confirm Password"
              />
              {formik.touched.confirmPassword && formik.errors.confirmPassword && (
                <FormHelperText error id="confirmPassword-error" sx={{ mx: 0 }}>
                  {formik.errors.confirmPassword}
                </FormHelperText>
              )}
            </FormControl>

            <Button
              fullWidth
              variant="contained"
              type="submit"
              disabled={isLoading}
              sx={{
                bgcolor: '#1e6b52',
                color: 'white',
                py: 1.8,
                borderRadius: 2,
                textTransform: 'none',
                fontSize: '1rem',
                fontWeight: 600,
                boxShadow: 'none',
                '&:hover': { bgcolor: '#154d3b', boxShadow: 'none' }
              }}
            >
              {isLoading ? 'Signing Up...' : 'Sign Up'}
            </Button>

            <Box sx={{ display: 'flex', alignItems: 'center', my: 0.5 }}>
              <Box sx={{ flex: 1, height: '1px', bgcolor: '#f0f0f0' }} />
              <Typography sx={{ px: 2, color: '#999', fontSize: '0.85rem' }}>or</Typography>
              <Box sx={{ flex: 1, height: '1px', bgcolor: '#f0f0f0' }} />
            </Box>

            <Box
              sx={{
                display: 'flex',
                justifyContent: 'center',
                gap: 1.5,
                width: '100%',
                mt: 1
              }}
            >
              {[
                { name: 'linkedin', color: '#0077b5', iconColor: 'white' },
                { name: 'google', color: '#ffffff', border: '#eee', iconColor: 'none' },
                { name: 'facebook', color: '#1877f2', iconColor: 'white' },
                { name: 'instagram', color: 'linear-gradient(45deg, #f09433 0%, #e6683c 25%, #dc2743 50%, #cc2366 75%, #bc1888 100%)', iconColor: 'white' }
              ].map((social) => (
                <IconButton
                  key={social.name}
                  onClick={() => handleSocialClick(social.name)}
                  disabled={isLoading}
                  sx={{
                    background: social.color,
                    backgroundColor: social.name === 'instagram' ? 'transparent' : social.color,
                    border: social.border ? `1px solid ${social.border}` : 'none',
                    color: social.iconColor,
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 0,
                    boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
                    transition: 'all 0.2s',
                    '&:hover': {
                      background: social.color,
                      backgroundColor: social.name === 'instagram' ? 'transparent' : social.color,
                      color: social.iconColor,
                      opacity: 0.9,
                      transform: 'translateY(-2px)'
                    },
                    '& .social-icon': {
                      width: 20,
                      height: 20
                    }
                  }}
                >
                  {social.name === 'google' ? (
                    <svg className="social-icon" viewBox="0 0 24 24">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                      <path d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l3.66-2.84z" fill="#FBBC05" />
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
                    </svg>
                  ) : social.name === 'linkedin' ? (
                    <svg className="social-icon" viewBox="0 0 24 24" fill="currentColor"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" /></svg>
                  ) : social.name === 'facebook' ? (
                    <svg className="social-icon" viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.469h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.469h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" /></svg>
                  ) : (
                    <svg className="social-icon" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm3.98-10.181a1.44 1.44 0 11-2.88 0 1.44 1.44 0 012.88 0z" /></svg>
                  )}
                </IconButton>
              ))}
            </Box>

            <Typography variant="body2" align="center" sx={{ color: '#4a4a4a', mt: 2, fontWeight: 600, fontSize: '0.95rem' }}>
              Sign up as an{' '}
              <Link
                href="/signup/organisation"
                style={{
                  color: '#1e6b52',
                  fontWeight: 700,
                  textDecoration: 'underline',
                  textUnderlineOffset: '3px'
                }}
              >
                Organisation
              </Link>
            </Typography>
          </Stack>
        </form>
      </Paper>

      {/* Single Sign-On (SSO) & OAuth Setup Guidance Dialog */}
      <Dialog
        open={showSsoConfigDialog}
        onClose={() => setShowSsoConfigDialog(false)}
        maxWidth="sm"
        fullWidth
        slotProps={{
          paper: {
            sx: { borderRadius: 3, p: 1 }
          }
        }}
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <LockPersonOutlinedIcon sx={{ color: '#1e6b52' }} />
            <Typography variant="h6" sx={{ fontWeight: 700, color: '#111827', fontSize: '1.1rem' }}>
              OAuth Single Sign-On (SSO) Setup
            </Typography>
          </Box>
          <IconButton onClick={() => setShowSsoConfigDialog(false)} size="small" aria-label="close">
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ pt: 1 }}>
          <Typography variant="body2" sx={{ color: '#4b5563', mb: 2 }}>
            To sign up using OAuth SSO (Google, LinkedIn, Facebook, Instagram), please configure your OAuth credentials in <code>.env.local</code>:
          </Typography>

          <Box sx={{ bgcolor: '#f8fafc', p: 2, borderRadius: 2, border: '1px solid #e2e8f0', mb: 2 }}>
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#1e6b52', display: 'block', mb: 1, textTransform: 'uppercase' }}>
              Option A: Auth0 Universal SSO (Google, LinkedIn, Facebook, Enterprise)
            </Typography>
            <Typography variant="body2" component="pre" sx={{ fontSize: '0.78rem', fontFamily: 'monospace', m: 0, color: '#0f172a', whiteSpace: 'pre-wrap' }}>
{`AUTH0_DOMAIN=your-tenant.us.auth0.com
AUTH0_CLIENT_ID=your_client_id
AUTH0_CLIENT_SECRET=your_client_secret
AUTH0_SECRET=generated_32_byte_secret
APP_BASE_URL=http://localhost:9002`}
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748b', display: 'block', mt: 1 }}>
              Allowed Callback URL: <code>http://localhost:9002/auth/callback</code>
            </Typography>
          </Box>

          <Box sx={{ bgcolor: '#f8fafc', p: 2, borderRadius: 2, border: '1px solid #e2e8f0' }}>
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#1e6b52', display: 'block', mb: 1, textTransform: 'uppercase' }}>
              Option B: Direct Google OAuth 2.0 (GIS)
            </Typography>
            <Typography variant="body2" component="pre" sx={{ fontSize: '0.78rem', fontFamily: 'monospace', m: 0, color: '#0f172a', whiteSpace: 'pre-wrap' }}>
{`NEXT_PUBLIC_GOOGLE_CLIENT_ID=your_id.apps.googleusercontent.com`}
            </Typography>
            <Typography variant="caption" sx={{ color: '#64748b', display: 'block', mt: 1 }}>
              Authorized Origin: <code>http://localhost:9002</code>
            </Typography>
          </Box>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => setShowSsoConfigDialog(false)}
            variant="contained"
            sx={{
              bgcolor: '#1e6b52',
              textTransform: 'none',
              fontWeight: 600,
              boxShadow: 'none',
              '&:hover': { bgcolor: '#154d3b', boxShadow: 'none' }
            }}
          >
            Got It
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
