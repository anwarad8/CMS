import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { applyServerFormErrors } from '../api/errorUtils';
import { AuthLayout } from '../components/AuthLayout';
import { Button } from '../components/ui/Button';
import { FormError } from '../components/ui/FormError';
import { Input } from '../components/ui/Input';
import { PasswordInput } from '../components/ui/PasswordInput';
import { useAuth } from '../context/AuthContext';
import { getDefaultRouteForRole } from '../utils/roleRoutes';
import { loginSchema } from '../validation/authSchemas';

const LOGIN_FIELDS = ['email', 'password'];

export function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState('');

  useEffect(() => {
    document.title = 'Log In | Campus Maintenance System';
  }, []);

  const {
    register,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
    defaultValues: {
      email: '',
      password: '',
    },
  });

  async function onSubmit(values) {
    setServerError('');

    try {
      const { user } = await login(values);
      toast.success(`Welcome back, ${user.name}!`);
      navigate(getDefaultRouteForRole(user.role), { replace: true });
    } catch (err) {
      const generalMessage = applyServerFormErrors(
        err,
        setError,
        LOGIN_FIELDS,
        setFocus
      );
      setServerError(generalMessage);
    }
  }

  return (
    <AuthLayout
      title="Sign in to your account"
      subtitle="Enter your campus email and password to access the maintenance portal."
      footerText="Don't have an account?"
      footerLinkText="Register"
      footerLinkTo="/register"
    >
      <form
        method="post"
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        aria-labelledby="auth-heading"
        className="space-y-5"
      >
        <FormError message={serverError} />

        <Input
          label="Campus email"
          type="email"
          autoComplete="email"
          spellCheck={false}
          autoCapitalize="none"
          enterKeyHint="next"
          placeholder="you@campus.edu"
          required
          error={errors.email?.message}
          {...register('email')}
        />

        <PasswordInput
          label="Password"
          autoComplete="current-password"
          enterKeyHint="done"
          placeholder="Enter your password"
          required
          error={errors.password?.message}
          {...register('password')}
        />

        <Button
          type="submit"
          variant="primary"
          fullWidth
          loading={isSubmitting}
          loadingText="Signing in..."
        >
          Sign in
        </Button>
      </form>
    </AuthLayout>
  );
}
