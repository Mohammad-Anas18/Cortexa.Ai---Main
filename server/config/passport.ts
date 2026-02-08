import '../env.js';
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { Strategy as GitHubStrategy } from 'passport-github2';
import { User } from '../models/User.js';
import { OrganizationAccount } from '../models/OrganizationAccount.js';

// Google Strategy
passport.use(
    new GoogleStrategy(
        {
            clientID: process.env.GOOGLE_CLIENT_ID || 'dummy',
            clientSecret: process.env.GOOGLE_CLIENT_SECRET || 'dummy',
            callbackURL: (() => {
                const url = process.env.API_URL ? `${process.env.API_URL}/auth/google/callback` : 'http://localhost:5005/auth/google/callback';
                console.log('Google Callback URL:', url);
                return url;
            })(),
            scope: ['profile', 'email'],
        },
        async (accessToken, refreshToken, profile, done) => {
            try {
                const email = profile.emails?.[0].value;
                if (!email) {
                    return done(new Error('No email found in Google profile'));
                }

                // Strictly find or create standalone Identity in 'users' table
                let user = await User.findOne({
                    $or: [{ googleId: profile.id }, { email }]
                });

                if (user) {
                    if (!user.googleId) {
                        user.googleId = profile.id;
                        user.auth_provider = 'google';
                        if (profile.photos?.[0].value) user.avatar = profile.photos[0].value;
                        await user.save();
                    }
                    return done(null, user);
                }

                // Create new standalone Identity
                user = await User.create({
                    full_name: profile.displayName,
                    email,
                    googleId: profile.id,
                    auth_provider: 'google',
                    is_verified: true, // OAuth emails are generally verified
                    avatar: profile.photos?.[0].value,
                });

                done(null, user);
            } catch (error) {
                done(error as Error);
            }
        }
    )
);

// GitHub Strategy
passport.use(
    new GitHubStrategy(
        {
            clientID: process.env.GITHUB_CLIENT_ID || 'dummy',
            clientSecret: process.env.GITHUB_CLIENT_SECRET || 'dummy',
            callbackURL: process.env.API_URL ? `${process.env.API_URL}/auth/github/callback` : 'http://localhost:5005/auth/github/callback',
            scope: ['user:email'],
        },
        async (accessToken: string, refreshToken: string, profile: any, done: any) => {
            try {
                const email = profile.emails?.[0].value || profile._json.email;
                if (!email) {
                    return done(new Error('No public email found in GitHub profile'));
                }

                // Strictly find or create standalone Identity in 'users' table
                let user = await User.findOne({
                    $or: [{ githubId: profile.id }, { email }]
                });

                if (user) {
                    if (!user.githubId) {
                        user.githubId = profile.id;
                        user.auth_provider = 'github';
                        if (profile.photos?.[0].value) user.avatar = profile.photos[0].value;
                        await user.save();
                    }
                    return done(null, user);
                }

                // Create new standalone Identity
                user = await User.create({
                    full_name: profile.displayName || profile.username,
                    email,
                    githubId: profile.id,
                    auth_provider: 'github',
                    is_verified: true,
                    avatar: profile.photos?.[0].value,
                });

                done(null, user);
            } catch (error) {
                done(error as Error);
            }
        }
    )
);

export default passport;
