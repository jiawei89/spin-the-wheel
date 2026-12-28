import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import ClassroomRandomNamePickerPage from "./ClassroomRandomNamePickerPage";
import DecisionWheelPage from "./DecisionWheelPage";
import HomePage from "./HomePage";
import { ContactPage } from "./ContactPage";
import { CustomWheelPage } from "./CustomWheelPage";
import { PricingPage } from "./PricingPage";
import { PrivacyPage } from "./PrivacyPage";
import RandomLetterGeneratorPage from "./RandomLetterGeneratorPage";
import RandomCountryGeneratorPage from "./RandomCountryGeneratorPage";
import RandomNameGeneratorPage from "./RandomNameGeneratorPage";
import RandomNamePickerPage from "./RandomNamePickerPage";
import RandomNumberGeneratorPage from "./RandomNumberGeneratorPage";
import RandomNumberWheelPage from "./RandomNumberWheelPage";
import RandomTeamGeneratorPage from "./RandomTeamGeneratorPage";
import { RandomnessPage } from "./RandomnessPage";
import { TermsPage } from "./TermsPage";
import { WheelsPage } from "./WheelsPage";
import WheelsAnimalPage from "./WheelsAnimalPage";
import WheelsColorWheelPickerPage from "./WheelsColorWheelPickerPage";
import WheelsChoresPage from "./WheelsChoresPage";
import WheelsCoinFlipPage from "./WheelsCoinFlipPage";
import WheelsCustomRangePage from "./WheelsCustomRangePage";
import WheelsDice16Page from "./WheelsDice16Page";
import WheelsLettersPage from "./WheelsLettersPage";
import WheelsNumbers110Page from "./WheelsNumbers110Page";
import WheelsNflTeamsPage from "./WheelsNflTeamsPage";
import WheelsNumbers120Page from "./WheelsNumbers120Page";
import WheelsPrizeDrawPage from "./WheelsPrizeDrawPage";
import WheelsTruthOrDarePage from "./WheelsTruthOrDarePage";
import WheelsUmamusumePage from "./WheelsUmamusumePage";
import WheelsWeekdaysPage from "./WheelsWeekdaysPage";
import WheelsWhatToEatPage from "./WheelsWhatToEatPage";
import WheelsYesNoPage from "./WheelsYesNoPage";
import YesNoWheelPage from "./YesNoWheelPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/classroom-random-name-picker/": ClassroomRandomNamePickerPage,
  "/contact/": ContactPage,
  "/custom-wheel/": CustomWheelPage,
  "/decision-wheel/": DecisionWheelPage,
  "/pricing/": PricingPage,
  "/privacy/": PrivacyPage,
  "/random-letter-generator/": RandomLetterGeneratorPage,
  "/random-country-generator/": RandomCountryGeneratorPage,
  "/random-name-generator/": RandomNameGeneratorPage,
  "/random-name-picker/": RandomNamePickerPage,
  "/random-number-generator/": RandomNumberGeneratorPage,
  "/random-number-wheel/": RandomNumberWheelPage,
  "/random-team-generator/": RandomTeamGeneratorPage,
  "/randomness/": RandomnessPage,
  "/terms/": TermsPage,
  "/wheels/": WheelsPage,
  "/wheels/animal/": WheelsAnimalPage,
  "/wheels/chores/": WheelsChoresPage,
  "/wheels/color-wheel-picker/": WheelsColorWheelPickerPage,
  "/wheels/coin-flip/": WheelsCoinFlipPage,
  "/wheels/custom-range/": WheelsCustomRangePage,
  "/wheels/dice-1-6/": WheelsDice16Page,
  "/wheels/letters/": WheelsLettersPage,
  "/wheels/nfl-teams/": WheelsNflTeamsPage,
  "/wheels/numbers-1-10/": WheelsNumbers110Page,
  "/wheels/numbers-1-20/": WheelsNumbers120Page,
  "/wheels/prize-draw/": WheelsPrizeDrawPage,
  "/wheels/truth-or-dare/": WheelsTruthOrDarePage,
  "/wheels/umamusume/": WheelsUmamusumePage,
  "/wheels/weekdays/": WheelsWeekdaysPage,
  "/wheels/what-to-eat/": WheelsWhatToEatPage,
  "/wheels/yes-no/": WheelsYesNoPage,
  "/yes-no-wheel/": YesNoWheelPage,
};

