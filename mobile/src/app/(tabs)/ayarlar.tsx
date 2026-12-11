import Constants from "expo-constants";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, Linking, Platform, Share, View } from "react-native";

import { PushSettings } from "~/components/PushSettings";
import { BingoSteps, DuelSteps, InfoSheet, MissingXISteps, MysterySteps, PossessionSteps, QuizSteps, RondoPairSteps, RushSteps, SpotSteps, TaktikSteps, TikiSteps, RondoSteps, WhoAmISteps } from "~/components/HowTo";
import { Text } from "~/components/Text";
import { Card, Page, Row, SectionLabel, Segmented, SwitchRow } from "~/components/ui";
import { deleteAccount, signOut, useAccount } from "~/lib/account";
import { analyticsAvailable, setAnalyticsOn, useAnalyticsOn } from "~/lib/analytics";
import { privacyOptionsAvailable, showPrivacyOptions, useConsentDone } from "~/lib/ads";
import { purchasesAvailable, usePlus } from "~/lib/plus";
import { BRAND, ROZET, TAKTIK, KIMIM, NOKTA, RONDO, KOSU } from "~/lib/brand";
import { ONBOARDING } from "~/lib/features";
import { useI18n } from "~/lib/i18n";
import { openPage, PRIVACY_URL, SUPPORT_URL } from "~/lib/links";
import { deleteMyData, restartApp } from "~/lib/privacy";
import { remindersDenied } from "~/components/ReminderAsk";
import { SHARE_URL } from "~/components/ShareCard";
import { remindersAvailable, setRemindersOn, useReminders } from "~/lib/reminders";
import { haptic, hapticsOn, setHapticsOn } from "~/lib/haptics";
import { play, setSoundsOn, soundsOn } from "~/lib/sound";
import { C, T } from "~/lib/theme";

// the store's own review page: unlike the in-app sheet it always opens, so the Settings row never looks dead
const REVIEW_URL = Platform.select({
  ios: "https://apps.apple.com/app/id6821740252?action=write-review",
  default: "https://play.google.com/store/apps/details?id=com.alprntrz.tiktako",
});

export default function SettingsTab() {
  const { t, locale, setLocale } = useI18n();
  const [sheet, setSheet] = useState<string | null>(null);
  // every game's rules, in the Games tab's order and with its art
  const games = [
    { key: "tiki", title: t("tikiTakaName"), image: BRAND.icon.tiki, steps: <TikiSteps /> },
    { key: "duel", title: t("dzName"), image: ROZET.duel, steps: <DuelSteps /> },
    { key: "quiz", title: t("qzName"), image: BRAND.icon.quiz, steps: <QuizSteps /> },
    { key: "pp", title: t("ppName"), image: BRAND.icon.possession, steps: <PossessionSteps /> },
    { key: "rd", title: "Rondo", image: RONDO.icon, steps: <RondoSteps /> },
    { key: "rdp", title: t("rdModePair"), image: RONDO.icon, steps: <RondoPairSteps /> },
    { key: "wm", title: t("wmName"), image: KIMIM.icon, steps: <WhoAmISteps /> },
    { key: "sp", title: t("spName"), image: NOKTA.icon, steps: <SpotSteps /> },
    { key: "taktik", title: t("ttkName"), image: TAKTIK.hero, steps: <TaktikSteps /> },
    { key: "mystery", title: t("myName"), image: BRAND.icon.mystery, steps: <MysterySteps /> },
    { key: "xi", title: t("missingXI"), image: BRAND.icon.practice, steps: <MissingXISteps /> },
    { key: "bingo", title: t("bingoName"), image: BRAND.icon.bingo, steps: <BingoSteps /> },
    { key: "rush", title: "Dribbling Rush", image: KOSU.hero, steps: <RushSteps /> },
  ];
  const open = games.find((g) => g.key === sheet);
  const account = useAccount();
  const confirmSignOut = () =>
    Alert.alert(t("signOutAsk"), t("signOutDesc"), [
      { text: t("cancel"), style: "cancel" },
      { text: t("signOut"), style: "destructive", onPress: () => signOut() },
    ]);
  // signed in: the account goes first (server), then everything on the phone
  const confirmDelete = () =>
    Alert.alert(account ? t("deleteAccount") : t("deleteDataAsk"), account ? t("deleteAccountDesc") : t("deleteDataDesc"), [
      { text: t("cancel"), style: "cancel" },
      {
        text: account ? t("deleteAccount") : t("deleteData"),
        style: "destructive",
        onPress: async () => {
          if (account) {
            try {
              await deleteAccount();
            } catch {
              return Alert.alert(t("deleteAccountFailed"));
            }
          }
          const { server } = await deleteMyData();
          Alert.alert(t("deleteDataDone"), server ? undefined : t("deleteDataOffline"), [{ text: "OK", onPress: restartApp }]);
        },
      },
    ]);
  const [sound, setSound] = useState(soundsOn() ? "on" : "off");
  const [buzz, setBuzz] = useState(hapticsOn() ? "on" : "off");
  const reminders = useReminders();
  const plus = usePlus();
  const consentDone = useConsentDone();
  const analyticsOn = useAnalyticsOn();

  return (
    <Page topInset>
      <Text style={T.largeTitle}>{t("tabSettings")}</Text>

      {(purchasesAvailable() || plus.active) && (
        <Card style={{ padding: 0, overflow: "hidden", marginTop: 14 }}>
          <Row
            icon="crown.fill"
            iconFallback="👑"
            color="#3B2A05"
            soft="#FACC15"
            title={t("plusName")}
            subtitle={plus.active ? t("plusActive") : t("plusSettingsDesc")}
            onPress={() => router.push("/plus")}
            last
          />
        </Card>
      )}

      <SectionLabel>{t("settingsLanguage")}</SectionLabel>
      <Segmented
        value={locale}
        onChange={setLocale}
        options={[
          { value: "tr", label: "Türkçe" },
          { value: "en", label: "English" },
          { value: "ar", label: "العربية" },
        ]}
      />

      <SectionLabel>{t("settingsSound")}</SectionLabel>
      <Segmented
        value={sound}
        onChange={(v) => {
          setSound(v);
          setSoundsOn(v === "on");
          if (v === "on") play("coin");
        }}
        options={[
          { value: "on", label: t("soundOn") },
          { value: "off", label: t("soundOff") },
        ]}
      />

      <SectionLabel>{t("settingsHaptics")}</SectionLabel>
      <Segmented
        value={buzz}
        onChange={(v) => {
          setBuzz(v);
          setHapticsOn(v === "on");
          if (v === "on") haptic.success();
        }}
        options={[
          { value: "on", label: t("soundOn") },
          { value: "off", label: t("soundOff") },
        ]}
      />

      {remindersAvailable && (
        <>
          <SectionLabel>{t("settingsReminders")}</SectionLabel>
          <Segmented
            value={reminders.on ? "on" : "off"}
            onChange={async (v) => {
              const on = await setRemindersOn(v === "on");
              if (v === "on" && !on) remindersDenied(t);
            }}
            options={[
              { value: "on", label: t("soundOn") },
              { value: "off", label: t("soundOff") },
            ]}
          />
          <Text style={[T.caption, { marginTop: 6 }]}>{t("settingsRemindersNote")}</Text>
        </>
      )}

      <PushSettings />

      <SectionLabel>{t("howToPlay")}</SectionLabel>
      <Card style={{ padding: 0, overflow: "hidden" }}>
        {games.map((g, i) => (
          <Row key={g.key} image={g.image} title={g.title} onPress={() => setSheet(g.key)} last={!ONBOARDING && i === games.length - 1} />
        ))}
        {ONBOARDING && <Row icon="sparkles" iconFallback="✨" color={C.greenMid} soft={C.greenSoft} title={t("obReplay")} onPress={() => router.push("/onboarding")} last />}
      </Card>

      {account && (
        <>
          <SectionLabel>{t("accountSection")}</SectionLabel>
          <Card style={{ padding: 0, overflow: "hidden" }}>
            <Row
              icon="rectangle.portrait.and.arrow.right"
              iconFallback="↩"
              color={C.text2}
              soft="#EEF2EF"
              title={t("signOut")}
              subtitle={t(account.provider === "apple" ? "signedInApple" : "signedInGoogle")}
              onPress={confirmSignOut}
              last
            />
          </Card>
        </>
      )}

      <SectionLabel>{t("privacyTitle")}</SectionLabel>
      <Card style={{ padding: 0, overflow: "hidden" }}>
        {analyticsAvailable() && <SwitchRow title={t("settingsAnalytics")} subtitle={t("settingsAnalyticsNote")} value={analyticsOn} onChange={setAnalyticsOn} />}
        <Row image={BRAND.settings.privacy} title={t("privacyPolicy")} onPress={() => openPage(PRIVACY_URL, t("linkFailed"))} />
        <Row image={BRAND.settings.support} title={t("support")} onPress={() => openPage(SUPPORT_URL, t("linkFailed"))} />
        <Row icon="star.fill" iconFallback="⭐" color="#B45309" soft="#FEF3C7" title={t("rateApp")} onPress={() => Linking.openURL(REVIEW_URL).catch(() => openPage(REVIEW_URL, t("linkFailed")))} />
        <Row icon="square.and.arrow.up" iconFallback="↗" color={C.greenMid} soft={C.greenSoft} title={t("shareApp")} onPress={() => Share.share({ message: `${t("shareAppMsg")} ${SHARE_URL}` }).catch(() => {})} />
        <Row icon="hand.raised.fill" iconFallback="✋" color={C.text2} soft="#EEF2EF" title={t("blockedTitle")} onPress={() => router.push("/engellenenler")} />
        {consentDone && privacyOptionsAvailable() && (
          <Row icon="lock.shield.fill" iconFallback="🛡" color={C.text2} soft="#EEF2EF" title={t("privacyOptions")} onPress={() => showPrivacyOptions()} />
        )}
        <Row image={BRAND.settings.delete} title={account ? t("deleteAccount") : t("deleteData")} onPress={confirmDelete} last />
      </Card>

      <SectionLabel>{t("about")}</SectionLabel>
      <Card>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={[T.body, { color: C.text }]}>{t("version")}</Text>
          <Text style={T.body}>{Constants.expoConfig?.version ?? "1.0.0"}</Text>
        </View>
      </Card>

      <InfoSheet visible={!!open} onClose={() => setSheet(null)} title={open?.title ?? ""}>
        {open?.steps}
      </InfoSheet>
    </Page>
  );
}
