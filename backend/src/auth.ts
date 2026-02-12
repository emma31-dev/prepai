import { Elysia, t } from 'elysia';
import { supabase } from './lib/supabase';
import { processImageStandard, validateImageFile } from './lib/imageProcessor';

// Email validation regex
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const authRoutes = new Elysia({ prefix: '/auth' })
  // POST /auth/signup
  .post(
    '/signup',
    async ({ body, set }) => {
      const { email, password, fullName } = body;

      console.log('Signup request:', { email, fullName, passwordLength: password?.length });

      // Validate email format
      if (!emailRegex.test(email)) {
        console.log('Invalid email format');
        set.status = 400;
        return { success: false, message: 'Invalid email format' };
      }

      // Validate password length
      if (password.length < 8) {
        console.log('Password too short');
        set.status = 400;
        return { success: false, message: 'Password must be at least 8 characters' };
      }

      // Create user with Supabase Auth
      console.log('Calling Supabase signUp...');
      
      // Get frontend URL for email redirect
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
      
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
          },
          emailRedirectTo: `${frontendUrl}/auth/verify-email`,
        },
      });

      console.log('Supabase response:', { userId: data?.user?.id, error: error?.message });

      if (error) {
        console.log('Supabase error:', error);
        // Check for duplicate email
        if (error.message.includes('already registered') || error.message.includes('already exists')) {
          set.status = 409;
          return { success: false, message: 'Email already registered' };
        }
        set.status = 400;
        return { success: false, message: error.message };
      }

      // Create user record in database
      if (data.user) {
        const { error: dbError } = await supabase.from('users').insert({
          id: data.user.id,
          email: email,
          full_name: fullName,
          plan_type: 'free',
          password_hash: 'supabase_auth', // Placeholder - actual password is managed by Supabase Auth
        });

        if (dbError) {
          console.error('Error creating user record:', dbError);
        }
      }

      return {
        success: true,
        message: 'Account created successfully. Please check your email for verification.',
        userId: data.user?.id,
      };
    },
    {
      body: t.Object({
        email: t.String(),
        password: t.String(),
        fullName: t.String(),
      }),
    }
  )


  // POST /auth/login
  .post(
    '/login',
    async ({ body, set }) => {
      const { email, password } = body;

      console.log('Login attempt for:', email);

      // Sign in with Supabase Auth
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        console.log('Login error:', error.message);
        // Check for unverified email
        if (error.message.includes('Email not confirmed')) {
          set.status = 403;
          return { success: false, message: 'Please verify your email before logging in' };
        }
        if (error.message.includes('Invalid login credentials')) {
          set.status = 401;
          return { success: false, message: 'Invalid email or password' };
        }
        set.status = 401;
        return { success: false, message: error.message };
      }

      console.log('Login successful for user:', data.user.id);

      // Fetch user profile from database
      let { data: userProfile, error: profileError } = await supabase
        .from('users')
        .select('*')
        .eq('id', data.user.id)
        .single();

      // If user doesn't exist by ID, try to find by email
      if (profileError && profileError.code === 'PGRST116') {
        console.log('User not found by ID, trying email lookup...');
        
        const { data: userByEmail, error: emailError } = await supabase
          .from('users')
          .select('*')
          .eq('email', data.user.email)
          .single();

        if (userByEmail && !emailError) {
          console.log('Found user by email, updating ID to match auth...');
          // User exists with different ID - update the ID to match Supabase Auth
          const { data: updatedUser, error: updateError } = await supabase
            .from('users')
            .update({ id: data.user.id })
            .eq('email', data.user.email)
            .select()
            .single();

          if (!updateError && updatedUser) {
            userProfile = updatedUser;
            profileError = null;
          } else {
            // If update fails, just use the existing user data
            console.log('Could not update user ID, using existing data');
            userProfile = userByEmail;
            profileError = null;
          }
        } else {
          // User truly doesn't exist - create them
          console.log('User not found in users table, creating record...');
          
          const { data: newUser, error: createError } = await supabase
            .from('users')
            .insert({
              id: data.user.id,
              email: data.user.email,
              full_name: data.user.user_metadata?.full_name || '',
              plan_type: 'free',
              password_hash: 'supabase_auth',
            })
            .select()
            .single();

          if (createError) {
            console.error('Error creating user record:', createError);
            // Still continue - we can return basic user data from auth
          } else {
            userProfile = newUser;
            profileError = null;
          }
        }
      } else if (profileError) {
        console.error('Error fetching user profile:', profileError);
      } else {
        console.log('User profile found:', { avatarUrl: userProfile?.avatar_url });
      }

      // Update last login timestamp
      await supabase
        .from('users')
        .update({ last_login_at: new Date().toISOString() })
        .eq('id', data.user.id);

      // Map user profile to camelCase for frontend
      const mappedUser = userProfile ? {
        id: userProfile.id,
        email: userProfile.email,
        fullName: userProfile.full_name,
        avatarUrl: userProfile.avatar_url,
        age: userProfile.age,
        planType: userProfile.plan_type,
        emailVerified: true, // If they can login, email is verified
      } : {
        id: data.user.id,
        email: data.user.email,
        fullName: data.user.user_metadata?.full_name || '',
        avatarUrl: null,
        age: null,
        planType: 'free',
        emailVerified: data.user.email_confirmed_at !== null,
      };

      console.log('Returning user with avatarUrl:', mappedUser.avatarUrl);

      return {
        success: true,
        message: 'Login successful',
        user: mappedUser,
        session: {
          accessToken: data.session.access_token,
          refreshToken: data.session.refresh_token,
          expiresAt: data.session.expires_at,
        },
      };
    },
    {
      body: t.Object({
        email: t.String(),
        password: t.String(),
      }),
    }
  )

  // POST /auth/signout
  .post(
    '/signout',
    async ({ set }) => {
      const { error } = await supabase.auth.signOut();

      if (error) {
        set.status = 500;
        return { success: false, message: 'Failed to sign out' };
      }

      return {
        success: true,
        message: 'Signed out successfully',
      };
    }
  )

  // PUT /auth/profile
  .put(
    '/profile',
    async ({ body, set }) => {
      const { userId, age, avatarUrl, planType } = body;

      console.log('Profile update request:', { userId, age, avatarUrl, planType });

      // Validate age if provided
      if (age !== undefined && (age < 13 || age > 120)) {
        set.status = 400;
        return { success: false, message: 'Age must be between 13 and 120' };
      }

      // First check if user exists
      let { data: existingUser, error: fetchError } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();

      // Handle case where user doesn't exist (PGRST116 = no rows found)
      if (fetchError && fetchError.code === 'PGRST116') {
        existingUser = null;
        fetchError = null;
      }

      console.log('Existing user check:', { found: !!existingUser, error: fetchError?.message });

      // Build update/insert data
      const userData: Record<string, unknown> = {
        updated_at: new Date().toISOString(),
      };

      if (age !== undefined) userData.age = age;
      if (avatarUrl !== undefined) userData.avatar_url = avatarUrl;
      if (planType !== undefined) userData.plan_type = planType;

      let data;
      let error;

      if (!existingUser) {
        // User doesn't exist - try to get email from Supabase Auth and create record
        console.log('User not found in users table, attempting to create...');
        
        const { data: authUser, error: authError } = await supabase.auth.admin.getUserById(userId);
        
        if (authError || !authUser?.user) {
          console.error('Could not find user in auth:', authError);
          set.status = 404;
          return { success: false, message: 'User not found. Please complete signup first.' };
        }

        // Create the user record
        const insertData = {
          id: userId,
          email: authUser.user.email,
          full_name: authUser.user.user_metadata?.full_name || '',
          plan_type: planType || 'free',
          password_hash: 'supabase_auth',
          ...userData,
        };

        console.log('Creating user record:', insertData);

        const result = await supabase
          .from('users')
          .insert(insertData)
          .select()
          .single();

        data = result.data;
        error = result.error;
      } else {
        // User exists - update
        console.log('Updating existing user with data:', userData);

        const result = await supabase
          .from('users')
          .update(userData)
          .eq('id', userId)
          .select()
          .single();

        data = result.data;
        error = result.error;
      }

      if (error) {
        console.error('Profile update/insert error:', error);
        set.status = 500;
        return { success: false, message: 'Failed to update profile: ' + error.message };
      }

      // Map to camelCase for frontend
      const mappedUser = {
        id: data.id,
        email: data.email,
        fullName: data.full_name,
        avatarUrl: data.avatar_url,
        age: data.age,
        planType: data.plan_type,
        emailVerified: true, // User must be verified to update profile
      };

      return {
        success: true,
        message: 'Profile updated successfully',
        user: mappedUser,
      };
    },
    {
      body: t.Object({
        userId: t.String(),
        age: t.Optional(t.Number()),
        avatarUrl: t.Optional(t.String()),
        planType: t.Optional(t.Union([t.Literal('free'), t.Literal('pro'), t.Literal('premium')])),
      }),
    }
  )

  // POST /auth/upload-avatar - Upload and process avatar image
  .post(
    '/upload-avatar',
    async ({ headers, body, set }) => {
      const authHeader = headers.authorization;

      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        set.status = 401;
        return { success: false, message: 'No access token provided' };
      }

      const accessToken = authHeader.replace('Bearer ', '');

      // Validate the session with Supabase
      const { data, error } = await supabase.auth.getUser(accessToken);

      if (error || !data.user) {
        set.status = 401;
        return { success: false, message: 'Invalid or expired session' };
      }

      const { file } = body;

      if (!file) {
        set.status = 400;
        return { success: false, message: 'No file provided' };
      }

      try {
        // Validate the file (smaller limit for avatars)
        validateImageFile(file, 5 * 1024 * 1024); // 5MB limit

        // Convert file to buffer
        const buffer = Buffer.from(await file.arrayBuffer());

        // Process avatar to standard 500x500 size
        const processed = await processImageStandard(buffer);

        // Generate filename
        const filename = `avatar_${Date.now()}.jpg`;
        const filePath = `${data.user.id}/${filename}`;

        // Upload to Supabase Storage
        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(filePath, processed.buffer, {
            contentType: 'image/jpeg',
            upsert: true
          });

        if (uploadError) {
          throw new Error(`Failed to upload avatar: ${uploadError.message}`);
        }

        // Get public URL
        const { data: urlData } = supabase.storage
          .from('avatars')
          .getPublicUrl(filePath);

        // Update user profile with new avatar URL
        const { data: updatedUser, error: updateError } = await supabase
          .from('users')
          .update({ avatar_url: urlData.publicUrl })
          .eq('id', data.user.id)
          .select()
          .single();

        if (updateError) {
          console.error('Failed to update user avatar URL:', updateError);
          // Still return success since upload worked
        }

        return {
          success: true,
          message: 'Avatar uploaded and processed successfully',
          avatarUrl: urlData.publicUrl,
          user: updatedUser ? {
            id: updatedUser.id,
            email: updatedUser.email,
            fullName: updatedUser.full_name,
            avatarUrl: updatedUser.avatar_url,
            age: updatedUser.age,
            planType: updatedUser.plan_type,
            emailVerified: true,
          } : undefined,
          processing: {
            originalSize: buffer.length,
            processedSize: processed.size,
            compressionRatio: Math.round((1 - (processed.size / buffer.length)) * 100),
            dimensions: `${processed.width}x${processed.height}`
          }
        };

      } catch (error) {
        console.error('Avatar upload error:', error);
        set.status = 500;
        return {
          success: false,
          message: error instanceof Error ? error.message : 'Failed to process avatar'
        };
      }
    },
    {
      body: t.Object({
        file: t.File()
      })
    }
  )

  // POST /auth/resend-verification
  .post(
    '/resend-verification',
    async ({ body, set }) => {
      const { email } = body;

      console.log('Resend verification request for:', email);

      try {
        const { error } = await supabase.auth.resend({
          type: 'signup',
          email,
        });

        if (error) {
          console.error('Resend verification error:', error);
          // Don't expose internal errors - just say it failed
          // But still return 200 to prevent email enumeration
          return { 
            success: true, 
            message: 'If an account exists with this email, a verification link has been sent.' 
          };
        }

        return {
          success: true,
          message: 'Verification email sent successfully',
        };
      } catch (err) {
        console.error('Resend verification exception:', err);
        // Return success anyway to prevent email enumeration
        return { 
          success: true, 
          message: 'If an account exists with this email, a verification link has been sent.' 
        };
      }
    },
    {
      body: t.Object({
        email: t.String(),
      }),
    }
  )

  // GET /auth/stats
  .get(
    '/stats',
    async ({ headers, set }) => {
      const authHeader = headers.authorization;

      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        set.status = 401;
        return { success: false, message: 'No access token provided' };
      }

      const accessToken = authHeader.replace('Bearer ', '');

      // Validate the session with Supabase
      const { data, error } = await supabase.auth.getUser(accessToken);

      if (error || !data.user) {
        set.status = 401;
        return { success: false, message: 'Invalid or expired session' };
      }

      try {
        // Try to get user stats from database, but fail fast if tables don't exist
        const { data: userStats, error: statsError } = await supabase
          .from('users')
          .select('streak_count, best_streak, total_tests_taken, age')
          .eq('id', data.user.id)
          .single();

        // If user table doesn't exist or user not found, return default stats quickly
        if (statsError) {
          console.warn('Database not ready or user not found:', statsError.message);
          return {
            success: true,
            stats: {
              streakCount: 0,
              bestStreak: 0,
              totalTestsTaken: 0,
              attendanceDays: [],
              thisMonthAttendance: 0,
              averageScore: 0,
              todaysAverageScore: 0,
              todaysTestCount: 0,
              totalTestsCompleted: 0,
              testHistory: [],
              subjectPerformance: {}
            }
          };
        }

        // Try to get test results, but don't wait too long
        const { data: testResults, error: resultsError } = await supabase
          .from('test_results')
          .select(`
            id,
            score,
            correct_answers,
            total_questions,
            time_taken_seconds,
            completed_at,
            created_at,
            status,
            test_id,
            tests!inner(
              id,
              title,
              difficulty,
              resource_id,
              resources!inner(
                title,
                category,
                topic
              )
            )
          `)
          .eq('user_id', data.user.id)
          .eq('status', 'completed')
          .not('completed_at', 'is', null)
          .order('completed_at', { ascending: false })
          .limit(50); // Limit results for faster loading

        // If test_results table doesn't exist, return basic user stats
        if (resultsError) {
          console.warn('Test results table not ready:', resultsError.message);
          return {
            success: true,
            stats: {
              streakCount: userStats?.streak_count || 0,
              bestStreak: userStats?.best_streak || 0,
              totalTestsTaken: userStats?.total_tests_taken || 0,
              attendanceDays: [],
              thisMonthAttendance: 0,
              averageScore: 0,
              todaysAverageScore: 0,
              todaysTestCount: 0,
              totalTestsCompleted: 0,
              testHistory: [],
              subjectPerformance: {}
            }
          };
        }

        const completedTests = testResults || [];

        // Calculate attendance data using mathematical operations
        const completedDates = completedTests.map(result => {
          const date = new Date(result.completed_at);
          return date.toDateString(); // Normalize to date string for uniqueness
        });
        
        const uniqueDates = [...new Set(completedDates)];
        const attendanceDays = uniqueDates.map(dateStr => new Date(dateStr));

        // Calculate current month attendance using date math
        const now = new Date();
        const currentMonth = now.getMonth();
        const currentYear = now.getFullYear();
        
        const thisMonthAttendance = attendanceDays.reduce((count, date) => {
          return (date.getMonth() === currentMonth && date.getFullYear() === currentYear) 
            ? count + 1 
            : count;
        }, 0);

        // Calculate average score using mathematical operations
        const scores = completedTests.map(result => result.score);
        const averageScore = scores.length > 0 
          ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length)
          : 0;

        // Calculate today's average score
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        const todaysTests = completedTests.filter(result => {
          const testDate = new Date(result.completed_at);
          return testDate >= today && testDate < tomorrow;
        });
        
        const todaysAverageScore = todaysTests.length > 0 
          ? Math.round(todaysTests.reduce((sum, test) => sum + test.score, 0) / todaysTests.length)
          : 0;

        // Calculate improvement trend (last 5 vs previous 5 tests)
        let improvementTrend = 0;
        if (completedTests.length >= 10) {
          const recent5Scores = completedTests.slice(0, 5).map(t => t.score);
          const previous5Scores = completedTests.slice(5, 10).map(t => t.score);
          
          const recentAvg = recent5Scores.reduce((sum, score) => sum + score, 0) / 5;
          const previousAvg = previous5Scores.reduce((sum, score) => sum + score, 0) / 5;
          
          improvementTrend = Math.round(recentAvg - previousAvg);
        }

        // Calculate streak information using date math
        let currentStreak = 0;
        let bestStreak = userStats?.best_streak || 0;
        
        if (attendanceDays.length > 0) {
          // Sort dates in descending order
          const sortedDates = attendanceDays.sort((a, b) => b.getTime() - a.getTime());
          
          // Calculate current streak
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          
          let streakDate = new Date(today);
          for (const date of sortedDates) {
            const testDate = new Date(date);
            testDate.setHours(0, 0, 0, 0);
            
            const daysDiff = Math.floor((streakDate.getTime() - testDate.getTime()) / (1000 * 60 * 60 * 24));
            
            if (daysDiff <= 1) {
              currentStreak++;
              streakDate = new Date(testDate);
              streakDate.setDate(streakDate.getDate() - 1);
            } else {
              break;
            }
          }
          
          // Update best streak if current is higher
          bestStreak = Math.max(bestStreak, currentStreak);
        }

        // Build test history with calculated metrics
        const testHistory = completedTests.slice(0, 50).map(result => {
          const test = result.tests as any; // Type assertion for nested query
          const resource = test?.resources?.[0];
          
          return {
            id: result.test_id,
            title: test?.title || 'Unknown Test',
            completedAt: result.completed_at,
            score: Math.round(result.score),
            category: resource?.category || 'other',
            topic: resource?.topic || 'Unknown Topic',
            difficulty: test?.difficulty || 'medium',
            timeTaken: result.time_taken_seconds,
            correctAnswers: result.correct_answers,
            totalQuestions: result.total_questions
          };
        });

        // Calculate additional performance metrics
        const passedTests = completedTests.filter(test => test.score >= 70).length;
        const excellentTests = completedTests.filter(test => test.score >= 90).length;
        const passRate = completedTests.length > 0 
          ? Math.round((passedTests / completedTests.length) * 100)
          : 0;

        // Calculate subject-wise performance
        const subjectPerformance = completedTests.reduce((acc, test) => {
          const testData = test.tests as any;
          
          // Handle both array and object structures for resources
          let resource;
          if (Array.isArray(testData?.resources)) {
            resource = testData.resources[0];
          } else if (testData?.resources) {
            resource = testData.resources;
          }
          
          const category = resource?.category || 'other';
          
          // Debug: Log the test data structure and category being used
          console.log(`Test "${testData?.title}":`, {
            testData: testData,
            resource: resource,
            category: category
          });
          
          if (!acc[category]) {
            acc[category] = { scores: [], count: 0 };
          }
          acc[category].scores.push(test.score);
          acc[category].count++;
          return acc;
        }, {} as Record<string, { scores: number[], count: number }>);

        // Debug: Log final subject performance
        console.log('Final subject performance:', Object.keys(subjectPerformance));

        // Calculate time-based metrics
        const totalTimeSpent = completedTests.reduce((total, test) => {
          return total + (test.time_taken_seconds || 0);
        }, 0);

        const averageTimePerTest = completedTests.length > 0 
          ? Math.round(totalTimeSpent / completedTests.length)
          : 0;

        return {
          success: true,
          stats: {
            // Basic stats
            streakCount: currentStreak,
            bestStreak: bestStreak,
            totalTestsTaken: userStats?.total_tests_taken || completedTests.length,
            attendanceDays: attendanceDays,
            thisMonthAttendance: thisMonthAttendance,
            averageScore: averageScore,
            todaysAverageScore: todaysAverageScore,
            todaysTestCount: todaysTests.length,
            totalTestsCompleted: completedTests.length,
            testHistory: testHistory,
            
            // Advanced calculated metrics
            passRate: passRate,
            excellentCount: excellentTests,
            improvementTrend: improvementTrend,
            totalTimeSpent: totalTimeSpent,
            averageTimePerTest: averageTimePerTest,
            subjectPerformance: subjectPerformance,
            
            // Recent performance (last 7 days)
            recentActivity: (() => {
              const sevenDaysAgo = new Date();
              sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
              
              const recentTests = completedTests.filter(test => 
                new Date(test.completed_at) >= sevenDaysAgo
              );
              
              return {
                testsCompleted: recentTests.length,
                averageScore: recentTests.length > 0 
                  ? Math.round(recentTests.reduce((sum, test) => sum + test.score, 0) / recentTests.length)
                  : 0,
                timeSpent: recentTests.reduce((total, test) => total + (test.time_taken_seconds || 0), 0)
              };
            })(),
            
            // Performance by difficulty
            difficultyPerformance: (() => {
              const byDifficulty = completedTests.reduce((acc, test) => {
                const testData = test.tests as any;
                const difficulty = testData?.difficulty || 'medium';
                if (!acc[difficulty]) {
                  acc[difficulty] = { scores: [], count: 0 };
                }
                acc[difficulty].scores.push(test.score);
                acc[difficulty].count++;
                return acc;
              }, {} as Record<string, { scores: number[], count: number }>);
              
              return Object.entries(byDifficulty).reduce((acc, [difficulty, data]) => {
                acc[difficulty] = {
                  averageScore: Math.round(data.scores.reduce((sum, score) => sum + score, 0) / data.count),
                  testCount: data.count
                };
                return acc;
              }, {} as Record<string, { averageScore: number, testCount: number }>);
            })()
          }
        };

        // TODO: Uncomment this section once database tables are properly set up
        /*
        // Get user stats from database
        const { data: userStats, error: statsError } = await supabase
          .from('users')
          .select('streak_count, best_streak, total_tests_taken')
          .eq('id', data.user.id)
          .single();

        if (statsError) {
          console.error('Error fetching user stats:', statsError);
          set.status = 500;
          return { success: false, message: 'Failed to fetch user statistics' };
        }

        // Get test results for attendance tracking
        const { data: testResults, error: resultsError } = await supabase
          .from('test_results')
          .select(`
            completed_at, 
            score,
            test_id,
            tests(title)
          `)
          .eq('user_id', data.user.id)
          .eq('status', 'completed')
          .order('completed_at', { ascending: false });

        if (resultsError) {
          console.error('Error fetching test results:', resultsError);
          set.status = 500;
          return { success: false, message: 'Failed to fetch test results' };
        }

        // Calculate attendance data
        const completedDates = testResults?.map(result => 
          new Date(result.completed_at).toDateString()
        ) || [];
        
        const uniqueDates = [...new Set(completedDates)];
        const attendanceDays = uniqueDates.map(dateStr => new Date(dateStr));

        // Calculate current month attendance
        const currentMonth = new Date().getMonth();
        const currentYear = new Date().getFullYear();
        const thisMonthAttendance = attendanceDays.filter(date => 
          date.getMonth() === currentMonth && date.getFullYear() === currentYear
        ).length;

        // Calculate average score
        const scores = testResults?.map(result => result.score) || [];
        const averageScore = scores.length > 0 
          ? Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length)
          : 0;

        return {
          success: true,
          stats: {
            streakCount: userStats?.streak_count || 0,
            bestStreak: userStats?.best_streak || 0,
            totalTestsTaken: userStats?.total_tests_taken || 0,
            attendanceDays: attendanceDays,
            thisMonthAttendance: thisMonthAttendance,
            averageScore: averageScore,
            totalTestsCompleted: testResults?.length || 0,
            testHistory: testResults?.map((result: any) => ({
              id: result.test_id,
              title: result.tests?.title || 'Unknown Test',
              completedAt: result.completed_at,
              score: result.score
            })) || []
          }
        };
        */
      } catch (err) {
        console.error('Error in stats endpoint:', err);
        set.status = 500;
        return { success: false, message: 'Internal server error' };
      }
    }
  )

  // GET /auth/session
  .get(
    '/session',
    async ({ headers, set }) => {
      const authHeader = headers.authorization;

      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        set.status = 401;
        return { success: false, message: 'No access token provided' };
      }

      const accessToken = authHeader.replace('Bearer ', '');

      // Check if this is a Google-authenticated session
      // Google tokens are prefixed with "google:" for identification
      const isGoogleAuth = accessToken.startsWith('google:');
      
      let userId: string | null = null;
      let userEmail: string | null = null;
      let emailVerified = false;

      if (isGoogleAuth) {
        // Handle Google-authenticated users
        const googleToken = accessToken.replace('google:', '');
        
        try {
          // Verify Google token by fetching user info
          const response = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
            headers: {
              Authorization: `Bearer ${googleToken}`,
            },
          });

          if (!response.ok) {
            set.status = 401;
            return { success: false, message: 'Invalid or expired Google session' };
          }

          const googleProfile = await response.json();
          userEmail = googleProfile.email;
          emailVerified = true; // Google verifies emails

          // Find user by Google ID or email
          const { data: user, error: userError } = await supabase
            .from('users')
            .select('*')
            .eq('email', userEmail)
            .single();

          if (userError || !user) {
            set.status = 401;
            return { success: false, message: 'User not found' };
          }

          userId = user.id;
        } catch (error) {
          console.error('Error validating Google session:', error);
          set.status = 401;
          return { success: false, message: 'Failed to validate Google session' };
        }
      } else {
        // Handle Supabase-authenticated users
        const { data, error } = await supabase.auth.getUser(accessToken);

        if (error || !data.user) {
          set.status = 401;
          return { success: false, message: 'Invalid or expired session' };
        }

        userId = data.user.id;
        userEmail = data.user.email || null;
        emailVerified = data.user.email_confirmed_at !== null;
      }

      if (!userId) {
        set.status = 401;
        return { success: false, message: 'Invalid session' };
      }

      // Fetch user profile from database
      let { data: userProfile, error: profileError } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();

      // If user doesn't exist by ID, try to find by email
      if (profileError && profileError.code === 'PGRST116' && userEmail) {
        console.log('User not found by ID during session check, trying email lookup...');
        
        const { data: userByEmail, error: emailError } = await supabase
          .from('users')
          .select('*')
          .eq('email', userEmail)
          .single();

        if (userByEmail && !emailError) {
          console.log('Found user by email, updating ID to match auth...');
          const { data: updatedUser, error: updateError } = await supabase
            .from('users')
            .update({ id: userId })
            .eq('email', userEmail)
            .select()
            .single();

          if (!updateError && updatedUser) {
            userProfile = updatedUser;
            profileError = null;
          } else {
            userProfile = userByEmail;
            profileError = null;
          }
        } else {
          // User truly doesn't exist - create them
          console.log('User not found in users table during session check, creating record...');
          
          const { data: newUser, error: createError } = await supabase
            .from('users')
            .insert({
              id: userId,
              email: userEmail,
              full_name: '',
              plan_type: 'free',
              password_hash: isGoogleAuth ? 'google_oauth' : 'supabase_auth',
              email_verified: emailVerified,
            })
            .select()
            .single();

          if (createError) {
            console.error('Error creating user record:', createError);
          } else {
            userProfile = newUser;
            profileError = null;
          }
        }
      } else if (profileError) {
        console.error('Error fetching user profile:', profileError);
      }

      // Map user profile to camelCase for frontend
      const mappedUser = userProfile ? {
        id: userProfile.id,
        email: userProfile.email,
        fullName: userProfile.full_name,
        avatarUrl: userProfile.avatar_url,
        age: userProfile.age,
        planType: userProfile.plan_type,
        emailVerified: userProfile.email_verified || emailVerified,
        isGoogleAuth: isGoogleAuth || !!userProfile.google_id, // Mark if Google-authenticated
      } : {
        id: userId,
        email: userEmail || '',
        fullName: '',
        avatarUrl: null,
        age: null,
        planType: 'free',
        emailVerified: emailVerified,
        isGoogleAuth: isGoogleAuth,
      };

      return {
        success: true,
        user: mappedUser,
        emailVerified: mappedUser.emailVerified,
      };
    }
  );