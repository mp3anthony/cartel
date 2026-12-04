import { useCallback, useEffect, useMemo, type ReactNode } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  NavigationContainer,
  type LinkingOptions,
  StackActions,
  type NavigationProp,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Body, ErrorNote, Heading, PrimaryButton, Screen } from './src/components/ui';
import { BackCircle, isDrillDown } from './src/components/BackCircle';
import { AppErrorBoundary } from './src/components/ErrorBoundary';
import { HeaderLogo } from './src/components/HeaderLogo';
import { BottomNav } from './src/components/BottomNav';
import { useAnonymousSession } from './src/hooks/useAnonymousSession';
import { useHousehold } from './src/hooks/useHousehold';
import { useLists } from './src/hooks/useLists';
import { envResult, type Env } from './src/lib/env';
import { getSupabaseClient } from './src/lib/supabase';
import { BottomNavReserveContext } from './src/navigation/bottomNavReserve';
import type { RootStackParamList } from './src/navigation/types';
import { ConfigErrorScreen } from './src/screens/ConfigErrorScreen';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { FeedbackScreen } from './src/screens/FeedbackScreen';
import { StoreMissingScreen } from './src/screens/StoreMissingScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { HouseholdSetupScreen } from './src/screens/HouseholdSetupScreen';
import { ListDetailScreen } from './src/screens/ListDetailScreen';
import { ListsScreen } from './src/screens/ListsScreen';
import { LocationCatalogScreen } from './src/screens/LocationCatalogScreen';
import { LocationsScreen } from './src/screens/LocationsScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { ShoppingScreen } from './src/screens/ShoppingScreen';
import { ThemeProvider, useTheme, useThemeMode } from './src/theme/ThemeProvider';
import type { Tokens } from './src/theme/tokens';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * What gives each screen a URL. Without it React Navigation never touches browser
 * history, and the Vercel build — the agreed review surface — answers Back by
 * leaving the app. The web origin is implicit, so only the native scheme (declared
 * in `app.json`) needs listing here.
 *
 * `Dashboard` takes the empty path as of #22 — it replaced `Lists` as the home
 * screen for every user, with or without a household. `Lists` keeps a real path of
 * its own (`/lists`) rather than losing one now that it isn't home: it's still a
 * screen someone can be deep-linked to or hit Back into.
 *
 * `initialRouteName` is what puts `Dashboard` underneath a deep-linked screen rather
 * than replacing it. Without it, opening `/list/<id>` cold builds a stack one screen
 * deep: the header draws no back button and browser Back leaves the app — the exact
 * failure the navigator was adopted to fix, reintroduced through the door deep links
 * use. The navigator's own `initialRouteName` does not cover this; a state
 * rehydrated from a URL is used as given.
 *
 * `Locations` carries no path template for `attachToListId` — that param is only
 * ever set via in-app `navigation.navigate(...)` from ListDetailScreen, never a URL,
 * so there is nothing for the linking config to parse out of a path.
 */
const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ['cartel://'],
  config: {
    initialRouteName: 'Dashboard',
    screens: {
      Dashboard: '',
      Lists: 'lists',
      ListDetail: 'list/:listId',
      HouseholdSetup: 'household/setup',
      // `household` is the pre-#109 path, kept as an alias so old links and PWA
      // bookmarks still land on Settings.
      Settings: { path: 'settings', alias: ['household'] },
      Locations: 'locations',
      LocationCatalog: 'location/:locationId',
      Shopping: 'shop/:listId',
      History: 'history',
      Feedback: 'feedback',
      StoreMissing: 'store-missing',
    },
  },
};

export default function App() {
  return (
    <ThemeProvider>
      {/* Insets read as zero without this provider, so the whole tree sits inside
          it — including the branches that never reach the navigator. */}
      <SafeAreaProvider>
        {envResult.ok ? (
          <AppErrorBoundary>
            <Bootstrapped env={envResult.env} />
          </AppErrorBoundary>
        ) : (
          <ConfigErrorScreen
            problem={envResult.problem}
            remedy={envResult.remedy}
          />
        )}
        <ThemedStatusBar />
        <ThemedPwaChrome />
      </SafeAreaProvider>
    </ThemeProvider>
  );
}

/** style is named for the icon color, inverted from the background: a dark
 * ground needs light icons ('light'), a light ground needs dark icons
 * ('dark') — opposite of resolvedScheme's own name. */
function ThemedStatusBar() {
  const { resolvedScheme } = useThemeMode();
  return <StatusBar style={resolvedScheme === 'dark' ? 'light' : 'dark'} />;
}

/**
 * Syncs the browser/installed-PWA chrome — the iOS status bar strip this
 * exists for (#31), also Android/desktop Chrome's address-bar tint — to the
 * live theme. Web only: `expo-status-bar` (`ThemedStatusBar`, above) is a
 * confirmed complete no-op on web (its `.web.ts` implementation is four
 * empty functions), so outside this component nothing here touches web
 * chrome at all.
 *
 * Two things get written, both best-effort and overlapping on purpose,
 * since the two mechanisms other apps document for this disagree with each
 * other on which one iOS actually honours for an *installed* PWA (see the
 * PR/issue for sources — genuinely conflicting, not just unresearched):
 *   1. Every `<meta name="theme-color">` tag's `content` (`public/index.html`
 *      ships two, split by `prefers-color-scheme`, as the pre-hydration/
 *      no-JS fallback) — writing the same resolved value to *both* forces an
 *      explicit in-app Light/Dark override to win regardless of which one
 *      the browser would otherwise treat as "matching" the OS scheme.
 *   2. `<body>`/`<html>`'s own inline background-color, since iOS 26 is
 *      reported to read the top element's painted background rather than
 *      theme-color for this.
 * Colors are the same `ground` hex `public/index.html` and
 * `public/manifest.json` already carry as static fallbacks — keep all three
 * in sync with `tokens.ts` by hand if the palette ever changes, the same
 * manual-sync convention `tokens.ts`'s own doc comment already relies on.
 *
 * What this can NOT do anything about, per real research (not just this
 * component's own doc comment) and flagged in the issue rather than silently
 * left: iOS's status-bar *icon* colour (`apple-mobile-web-app-status-bar-style`)
 * is a static value baked into `index.html`, with no documented
 * `prefers-color-scheme`-equivalent and no confirmed live-update path for an
 * already-installed home-screen icon — so it can only ever pick one static
 * icon colour, which is legible in one theme and not the other. Left
 * unset (iOS default) rather than guessed at here; that's a real design
 * trade-off for the human to make, not an engineering gap to silently patch
 * around.
 */
function ThemedPwaChrome() {
  const tokens = useTheme();
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') {
      return;
    }
    const ground = tokens.color.ground;
    document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
      meta.setAttribute('content', ground);
    });
    document.body.style.backgroundColor = ground;
    document.documentElement.style.backgroundColor = ground;
  }, [tokens]);
  return null;
}

/**
 * The boot states stay branches and only the destinations become routes.
 *
 * Booting, failing to get a session and failing to load the household are not places
 * — you cannot navigate back to them and they have no URL worth writing down — so
 * putting them in the navigator would buy history entries nobody wants. Everything
 * past them is a place, which is why the household branch registers screens instead
 * of returning them: from Slice 2 on, back and the browser URL have to mean
 * something, and that is the whole reason the navigator was adopted.
 *
 * `Dashboard` is home for every user, with or without a household — `Lists` held
 * this role from Slice 2 through Slice 9, but #22 gave it its own standalone screen
 * and moved the entry point to a real Dashboard. Slice 1 made the household screens
 * the whole app for anyone without a household, and Slice 2 could not keep that: a
 * user who has never created or joined one still builds lists, so the household
 * became a place you go rather than the door you come in through — that is still
 * true here, just one hop further from the door than it used to be.
 *
 * `Settings` is always registered (#109) and shows the household section for both
 * states. Only `HouseholdSetup` depends on the data: it exists while there is no
 * household, so the create/join forms cannot be reached by someone already in one.
 *
 * The list index is loaded here rather than inside the screen that shows it, because
 * the detail screen reads its own list's name and scope out of the same array. One
 * copy means promoting a list on the detail screen changes the badge on the index
 * too, without either screen knowing the other exists.
 */
function Bootstrapped({ env }: { env: Env }) {
  const client = useMemo(() => getSupabaseClient(env), [env]);
  const session = useAnonymousSession(client);
  const ready = session.status === 'ready';
  const { view, refresh, reload } = useHousehold(client, ready);
  const lists = useLists(client, ready);
  const tokens = useTheme();

  // A function, not a plain object: #157's back circle needs each screen's own `navigation`
  // to pop with, and the `route` to tell a drill-down screen from a top-level one. The
  // header has no right control (#158: Settings is the gear in the bottom pill), except the
  // Lists screen's "New list" add circle (#245), which that screen sets itself.
  const screenOptions = useCallback(
    ({
      navigation,
      route,
    }: {
      navigation: NavigationProp<RootStackParamList>;
      route: Parameters<typeof isDrillDown>[0];
    }) => ({
      ...headerOptions(tokens),
      headerLeft: isDrillDown(route)
        ? () => <BackCircle navigation={navigation} />
        : () => null,
    }),
    [tokens],
  );

  // The bottom pill (#158) is drawn once here, in flow under the active screen, rather
  // than per screen. `BottomNavReserveContext` tells `Screen` (and bottom-fixed elements)
  // that the pill already owns the home-bar inset.
  const layout = useCallback(
    ({
      children,
      state,
      navigation,
    }: {
      children: ReactNode;
      state: { routes: { name: string }[]; index: number; routeNames: string[] };
      navigation: { dispatch: (action: ReturnType<typeof StackActions.popTo>) => void };
    }) => {
      const focused = state.routes[state.index]?.name;
      return (
        <BottomNavReserveContext.Provider value={focused !== 'Shopping'}>
          <View style={{ flex: 1 }}>
            <View style={{ flex: 1 }}>{children}</View>
            <BottomNav state={state} navigation={navigation} />
          </View>
        </BottomNavReserveContext.Provider>
      );
    },
    [],
  );

  if (session.status === 'error') {
    return (
      <Screen>
        <Heading>Cartel can’t start</Heading>
        <Body>The app could not establish a session.</Body>
        <ErrorNote message={session.message} />
        <PrimaryButton label="Try again" onPress={session.retry} />
      </Screen>
    );
  }

  if (session.status === 'loading' || view.status === 'loading') {
    return <Loading />;
  }

  if (view.status === 'error') {
    return (
      <Screen>
        <Heading>Something went wrong</Heading>
        <ErrorNote message={view.message} />
        <PrimaryButton label="Try again" onPress={refresh} />
      </Screen>
    );
  }

  const state = view.state;

  return (
    <NavigationContainer linking={linking} fallback={<Loading />}>
      <Stack.Navigator
        initialRouteName="Dashboard"
        screenOptions={screenOptions}
        layout={layout}
      >
        <Stack.Screen name="Dashboard" options={{ title: 'Cartel' }}>
          {(props) => (
            <DashboardScreen
              {...props}
              client={client}
              listsView={lists.view}
              onListsChanged={lists.refresh}
              household={state.status === 'member' ? state.household : null}
            />
          )}
        </Stack.Screen>

        <Stack.Screen name="Lists" options={{ title: 'Lists' }}>
          {(props) => (
            <ListsScreen
              {...props}
              client={client}
              view={lists.view}
              refresh={lists.refresh}
              household={state.status === 'member' ? state.household : null}
            />
          )}
        </Stack.Screen>

        {/* The title is a placeholder: the screen replaces it with the list's name
            once the index resolves, which on a cold deep link is a moment later. */}
        <Stack.Screen name="ListDetail" options={{ title: 'List' }}>
          {(props) => (
            <ListDetailScreen
              {...props}
              client={client}
              lists={lists.view}
              onListsChanged={lists.refresh}
              inHousehold={state.status === 'member'}
              household={state.status === 'member' ? state.household : null}
            />
          )}
        </Stack.Screen>

        <Stack.Screen name="Locations" options={{ title: 'Stores' }}>
          {(props) => (
            <LocationsScreen
              {...props}
              client={client}
              onListsChanged={lists.refresh}
            />
          )}
        </Stack.Screen>

        {/* Title is a placeholder for the same reason ListDetail's is: the screen
            replaces it with the real location name once useLocations resolves. No
            onListsChanged/lists props — #65's catalog never touches lists/list_items. */}
        <Stack.Screen name="LocationCatalog" options={{ title: 'Item catalog' }}>
          {(props) => (
            <LocationCatalogScreen {...props} client={client} />
          )}
        </Stack.Screen>

        {/* Title is a placeholder for the same reason ListDetail's is: the screen
            replaces it with the list's name once the index resolves. */}
        <Stack.Screen name="Shopping" options={{ title: 'Shopping' }}>
          {(props) => (
            <ShoppingScreen
              {...props}
              client={client}
              lists={lists.view}
              onListsChanged={lists.refresh}
            />
          )}
        </Stack.Screen>

        <Stack.Screen name="History" options={{ title: 'History' }}>
          {(props) => (
            <HistoryScreen
              {...props}
              client={client}
              onListsChanged={lists.refresh}
              household={state.status === 'member' ? state.household : null}
            />
          )}
        </Stack.Screen>

        <Stack.Screen name="Feedback" options={{ title: 'Feedback' }}>
          {(props) => <FeedbackScreen {...props} client={client} />}
        </Stack.Screen>

        <Stack.Screen name="StoreMissing" options={{ title: 'Store missing' }}>
          {(props) => <StoreMissingScreen {...props} client={client} />}
        </Stack.Screen>

        {/* Always registered (#109): it shows the household section either way, and
            reloads the household itself each time it opens. */}
        <Stack.Screen name="Settings" options={{ title: 'Settings' }}>
          {(props) => (
            <SettingsScreen
              {...props}
              client={client}
              household={state}
              onReload={reload}
              listsView={lists.view}
              onListsChanged={lists.refresh}
            />
          )}
        </Stack.Screen>

        {state.status === 'none' ? (
          <Stack.Screen name="HouseholdSetup" options={{ title: 'Household' }}>
            {(props) => (
              <HouseholdSetupScreen {...props} client={client} onJoined={refresh} />
            )}
          </Stack.Screen>
        ) : null}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

/**
 * The header is the one surface the navigator draws itself, so it is also the one
 * place tokens have to be handed over rather than read.
 *
 * `headerTitle` renders the wordmark (`HeaderLogo`) in place of each screen's plain
 * text name — every `Stack.Screen`'s own `title` string still stands, just no longer
 * drawn here: it's what sets the browser tab title, and what `ListDetailScreen`/
 * `ShoppingScreen` overwrite via `navigation.setOptions({ title: ... })` once their
 * list loads. `headerTitleStyle` is gone because it only ever styled the default
 * text-based title, which nothing here still renders.
 *
 * `headerBackVisible: false` hides the native-stack's own back chevron: the app draws
 * its own circular back control instead (#157, `BackCircle`), on drill-down screens
 * only. `headerLeft` is the single wiring point for it, set per screen in
 * `screenOptions` (not here, since it depends on the route). That is also why both
 * are needed: `headerBackVisible` is only read by native-stack's *native* header path
 * (`react-native-screens`, unavailable on web), not by the JS `Header` component
 * `@react-navigation/elements` falls back to on web, which defaults `headerLeft` to
 * a `HeaderBackButton` whenever `navigation.canGoBack()` is true. An explicit
 * `headerLeft` (a circle or `() => null`) is what that web fallback actually checks.
 *
 * The wordmark is left-aligned (Ant, 2026-10-07), beside the back circle on drill-down
 * screens; the header has no right control (bar the Lists screen's add circle, #245).
 */
function headerOptions(tokens: Tokens) {
  return {
    headerStyle: { backgroundColor: tokens.color.ground },
    headerTintColor: tokens.color.textPrimary,
    headerTitle: () => <HeaderLogo />,
    headerTitleAlign: 'left' as const,
    headerShadowVisible: false,
    headerBackVisible: false,
    contentStyle: { backgroundColor: tokens.color.ground },
  };
}

function Loading() {
  const tokens = useTheme();

  return (
    <Screen>
      <ActivityIndicator color={tokens.color.accent} size="large" />
    </Screen>
  );
}
