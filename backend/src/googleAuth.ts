import { Elysia, t } from 'elysia';
import { googleOAuthClient, GOOGLE_CONFIG } from './lib/googleOAuth';
import { supabase } from './lib/supabase';

export const googleAuthRoutes = new Elysia({ prefix: '/auth/google' })
  // GET /auth/google/url - Generate OAuth authorization URL
  .get('/url', async ({ set }) => {
    try {
      // Generate OAuth authorization URL with configured scopes
      const authUrl = googleOAuthClient.generateAuthUrl({
        access_type: 'offline', // Request refresh token
        scope: GOOGLE_CONFIG.scopes,
        prompt: 'consent', // Force consent screen to ensure refresh token
      });

      return {
        success: true,
        url: authUrl,
      };
    } catch (error) {
      console.error('Error generating Google auth URL:', error);
      set.status = 500;
      return {
        success: false,
        message: 'Failed to generate authorization URL',
      };
    }
  })

  // POST /auth/google/callback - Handle OAuth callback
  .post(
    '/callback',
    async ({ body, set }) => {
      const { code } = body;

      if (!code) {
        set.status = 400;
        return {
          success: false,
          message: 'Authorization code is required',
        };
      }

      try {
        // Exchange authorization code for tokens
        let tokens;
        try {
          const tokenResponse = await googleOAuthClient.getToken(code);
          tokens = tokenResponse.tokens;
        } catch (tokenError: any) {
          console.error('Token exchange error:', tokenError);
          
          // Handle specific OAuth errors
          if (tokenError.response?.data?.error === 'invalid_grant') {
            set.status = 400;
            return {
              success: false,
              message: 'Invalid or expired authorization code',
              errorCode: 'INVALID_GRANT',
            };
          }
          
          if (tokenError.response?.data?.error === 'access_denied') {
            set.status = 403;
            return {
              success: false,
              message: 'User denied Google Drive access',
              errorCode: 'ACCESS_DENIED',
            };
          }
          
          set.status = 401;
          return {
            success: false,
            message: 'Failed to exchange authorization code for tokens',
            errorCode: 'TOKEN_EXCHANGE_FAILED',
          };
        }
        
        if (!tokens.access_token || !tokens.refresh_token) {
          set.status = 401;
          return {
            success: false,
            message: 'Failed to obtain access tokens from Google',
            errorCode: 'MISSING_TOKENS',
          };
        }

        // Set credentials for this request
        googleOAuthClient.setCredentials(tokens);

        // Retrieve user profile from Google
        let googleProfile;
        try {
          const response = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
            headers: {
              Authorization: `Bearer ${tokens.access_token}`,
            },
          });

          if (!response.ok) {
            const errorText = await response.text();
            console.error('Google profile fetch failed:', response.status, errorText);
            throw new Error(`Failed to fetch user profile: ${response.status}`);
          }

          googleProfile = await response.json();
        } catch (profileError) {
          console.error('Error fetching Google profile:', profileError);
          set.status = 500;
          return {
            success: false,
            message: 'Failed to retrieve user profile from Google',
            errorCode: 'PROFILE_FETCH_FAILED',
          };
        }

        const { email, name, picture, id: googleId } = googleProfile;

        if (!email) {
          set.status = 400;
          return {
            success: false,
            message: 'Email not provided by Google',
            errorCode: 'MISSING_EMAIL',
          };
        }

        // Calculate token expiry time
        const tokenExpiresAt = tokens.expiry_date || Date.now() + 3600000; // Default 1 hour

        // Check if user exists in database by email
        const { data: existingUser, error: fetchError } = await supabase
          .from('users')
          .select('*')
          .eq('email', email)
          .single();

        let userId: string;
        let needsProfileCompletion = false;
        let userProfile: any;

        if (fetchError && fetchError.code === 'PGRST116') {
          // User doesn't exist - create new user
          console.log('Creating new user with Google account:', email);

          // Create user in Supabase Auth first
          const { data: authData, error: authError } = await supabase.auth.signUp({
            email,
            password: Math.random().toString(36).slice(-16) + Math.random().toString(36).slice(-16), // Random password
            options: {
              data: {
                full_name: name,
                avatar_url: picture,
              },
              emailRedirectTo: undefined, // No email verification needed for Google users
            },
          });

          if (authError) {
            console.error('Error creating auth user:', authError);
            
            // Check if user already exists in auth
            if (authError.message?.includes('already registered')) {
              set.status = 409;
              return {
                success: false,
                message: 'An account with this email already exists',
                errorCode: 'USER_EXISTS',
              };
            }
            
            set.status = 500;
            return {
              success: false,
              message: 'Failed to create user account',
              errorCode: 'USER_CREATION_FAILED',
            };
          }

          userId = authData.user!.id;

          // Create user record in database
          const { data: newUser, error: dbError } = await supabase
            .from('users')
            .insert({
              id: userId,
              email,
              full_name: name || '',
              avatar_url: picture || null,
              plan_type: 'free',
              email_verified: true, // Google has verified the email
              password_hash: 'google_oauth', // Placeholder
              google_id: googleId,
              google_refresh_token: tokens.refresh_token,
              google_token_expires_at: tokenExpiresAt,
            })
            .select()
            .single();

          if (dbError) {
            console.error('Error creating user record:', dbError);
            
            // Check for duplicate Google ID
            if (dbError.code === '23505' && dbError.message?.includes('google_id')) {
              set.status = 409;
              return {
                success: false,
                message: 'This Google account is already linked to another user',
                errorCode: 'GOOGLE_ACCOUNT_LINKED',
              };
            }
            
            set.status = 500;
            return {
              success: false,
              message: 'Failed to create user profile',
              errorCode: 'PROFILE_CREATION_FAILED',
            };
          }

          userProfile = newUser;
          needsProfileCompletion = true; // New users need to complete age and plan selection
        } else if (existingUser) {
          // User exists - update with Google tokens
          console.log('Updating existing user with Google tokens:', email);

          userId = existingUser.id;

          const { data: updatedUser, error: updateError } = await supabase
            .from('users')
            .update({
              google_id: googleId,
              google_refresh_token: tokens.refresh_token,
              google_token_expires_at: tokenExpiresAt,
              avatar_url: picture || existingUser.avatar_url, // Update avatar if provided
              updated_at: new Date().toISOString(),
            })
            .eq('id', userId)
            .select()
            .single();

          if (updateError) {
            console.error('Error updating user with Google tokens:', updateError);
            
            // Check for duplicate Google ID
            if (updateError.code === '23505' && updateError.message?.includes('google_id')) {
              set.status = 409;
              return {
                success: false,
                message: 'This Google account is already linked to another user',
                errorCode: 'GOOGLE_ACCOUNT_LINKED',
              };
            }
            
            set.status = 500;
            return {
              success: false,
              message: 'Failed to update user profile',
              errorCode: 'PROFILE_UPDATE_FAILED',
            };
          }

          userProfile = updatedUser;
          // Check if profile is complete (age and plan_type are set)
          needsProfileCompletion = !updatedUser.age || !updatedUser.plan_type;
        } else {
          // Unexpected error
          console.error('Unexpected error fetching user:', fetchError);
          set.status = 500;
          return {
            success: false,
            message: 'Failed to process user account',
          };
        }

        // Generate Supabase session for Google-authenticated users
        // For Google users, we'll use a special token format that the session endpoint can validate
        // The session endpoint will recognize "google:" prefix and validate against Google's API
        const session = {
          accessToken: `google:${tokens.access_token}`,
          refreshToken: tokens.refresh_token || '',
          expiresAt: Math.floor(tokenExpiresAt / 1000),
        };

        // Map user profile to camelCase for frontend
        const mappedUser = {
          id: userProfile.id,
          email: userProfile.email,
          fullName: userProfile.full_name,
          avatarUrl: userProfile.avatar_url,
          age: userProfile.age,
          planType: userProfile.plan_type,
          emailVerified: true,
        };

        return {
          success: true,
          message: 'Authentication successful',
          user: mappedUser,
          session,
          needsProfileCompletion,
        };
      } catch (error) {
        console.error('Google OAuth callback error:', error);
        
        // Provide more specific error messages
        if (error instanceof Error) {
          // Network errors
          if (error.message.includes('ENOTFOUND') || error.message.includes('ECONNREFUSED')) {
            set.status = 503;
            return {
              success: false,
              message: 'Unable to connect to Google services',
              errorCode: 'NETWORK_ERROR',
            };
          }
          
          // Timeout errors
          if (error.message.includes('timeout')) {
            set.status = 504;
            return {
              success: false,
              message: 'Request to Google services timed out',
              errorCode: 'TIMEOUT_ERROR',
            };
          }
        }
        
        set.status = 500;
        return {
          success: false,
          message: error instanceof Error ? error.message : 'Authentication failed',
          errorCode: 'UNKNOWN_ERROR',
        };
      }
    },
    {
      body: t.Object({
        code: t.String(),
      }),
    }
  );
