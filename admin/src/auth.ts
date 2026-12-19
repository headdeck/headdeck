import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";

import {AuthSchema} from "@headdeck/shared";

import {
    validateHeadscaleCredentials,
} from "@/lib/api/connection";

import {
    HeadscaleApiError,
} from "@/lib/api/headscale-transport";

export const {handlers, auth, signIn, signOut} = NextAuth({
    session: {
        strategy: "jwt",
        maxAge: 60 * 60 * 8,
    },

    pages: {
        signIn: `${process.env.BASE_PATH?.replace(/\/+$/, "") || ""}/login`,
    },

    providers: [
        Credentials({
            credentials: {
                apiKey: {
                    label: "API Key",
                    type: "password",
                },
            },

            async authorize(credentials) {
                const parsed =
                    AuthSchema.LoginSchema.safeParse(credentials);

                if (!parsed.success) {
                    return null;
                }

                try {
                    await validateHeadscaleCredentials(
                        parsed.data.apiKey,
                    );
                } catch (error) {
                    if (
                        error instanceof HeadscaleApiError &&
                        (error.status === 401 || error.status === 403)
                    ) {
                        return null;
                    }

                    throw error;
                }

                return {
                    id: "headscale",
                    apiKey: parsed.data.apiKey,
                };
            },
        }),
    ],

    callbacks: {
        async jwt({token, user}) {
            if (user && "apiKey" in user) {
                token.apiKey = user.apiKey;
            }

            return token;
        },

        async session({session}) {
            return session;
        },
    },
});