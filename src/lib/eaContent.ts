export type EaProduct = {
  eyebrow: string
  name: string
  title: string
  description: string
  platform: string
  format: string
  badges: readonly string[]
}

export type EaMetric = {
  value: string
  label: string
  detail: string
}

export type EaFeature = {
  id: string
  icon: string
  title: string
  description: string
}

export type EaStep = {
  number: string
  title: string
  description: string
}

export type EaPlan = {
  id: 'lifetime' | 'subscription'
  name: string
  price: string
  cadence: string
  description: string
  liveAccounts: number
  features: readonly string[]
  updatePolicy: string
  licensePolicy: string
  featured: boolean
  cta: {
    label: string
    href: string
  }
}

export type EaFaq = {
  question: string
  answer: string
}

export type EaRiskCopy = {
  eyebrow: string
  title: string
  summary: string
  disclaimer: string
}

export const EA_PRODUCT = {
  eyebrow: 'MT5 AUTOMATION // LICENSED DELIVERY',
  name: 'RAGNAR EA',
  title: 'A focused automation engine for MetaTrader 5.',
  description:
    'Run a rules-based Expert Advisor on your own MT5 terminal and brokerage account. Choose a lifetime license for one account or a subscription for broader coverage and continuous updates.',
  platform: 'MetaTrader 5',
  format: 'MQ5 Expert Advisor',
  badges: ['Runs on your MT5 terminal', 'Account-bound license', 'Setup support included'],
} as const satisfies EaProduct

export const EA_METRICS = [
  {
    value: 'MT5',
    label: 'Native platform',
    detail: 'Built for the MetaTrader 5 desktop terminal.',
  },
  {
    value: '1 or 3',
    label: 'Live accounts',
    detail: 'License capacity depends on the plan you choose.',
  },
  {
    value: 'Direct',
    label: 'Delivery',
    detail: 'License and setup instructions are sent after payment is confirmed.',
  },
] as const satisfies readonly EaMetric[]

export const EA_FEATURES = [
  {
    id: 'rules-based',
    icon: 'Workflow',
    title: 'Rules-based execution',
    description:
      'Automates the configured trading logic consistently while your MT5 terminal is running.',
  },
  {
    id: 'controls',
    icon: 'SlidersHorizontal',
    title: 'Configurable controls',
    description:
      'Adjust the available EA inputs inside MT5 to match your account and risk preferences.',
  },
  {
    id: 'licensing',
    icon: 'KeyRound',
    title: 'Clear account licensing',
    description:
      'Each plan states how many live MT5 accounts may be activated under the license.',
  },
  {
    id: 'delivery',
    icon: 'PackageCheck',
    title: 'Guided delivery',
    description:
      'Receive the EA package, activation details, and practical installation instructions by email.',
  },
  {
    id: 'updates',
    icon: 'RefreshCw',
    title: 'Plan-specific updates',
    description:
      'Lifetime purchases cover the purchased major version; subscriptions include continuous updates while active.',
  },
  {
    id: 'support',
    icon: 'LifeBuoy',
    title: 'Setup support',
    description:
      'Email support covers installation, activation, and getting the EA running on a compatible MT5 terminal.',
  },
] as const satisfies readonly EaFeature[]

export const EA_STEPS = [
  {
    number: '01',
    title: 'Choose your license',
    description: 'Pick lifetime access for one live account or a subscription for up to three.',
  },
  {
    number: '02',
    title: 'Request purchase',
    description:
      'Use the plan button to email your order request. Payment details are confirmed directly before delivery.',
  },
  {
    number: '03',
    title: 'Activate in MT5',
    description:
      'Receive the EA, license details, and setup guide, then install and configure it on your terminal.',
  },
] as const satisfies readonly EaStep[]

export const EA_PLANS = [
  {
    id: 'lifetime',
    name: 'Lifetime License',
    price: '$299',
    cadence: 'one-time payment',
    description: 'Own a license for the purchased major version on one live MT5 account.',
    liveAccounts: 1,
    features: [
      '1 live MT5 account',
      'Lifetime use of the purchased major version',
      'Updates for the purchased major version',
      'EA package and installation guide',
      'Activation and setup support',
    ],
    updatePolicy:
      'Includes fixes and updates released for the major version purchased. Future major versions are separate products.',
    licensePolicy:
      'Licensed to one live MT5 account. Contact support if the licensed account needs to be replaced.',
    featured: false,
    cta: {
      label: 'Request lifetime license',
      href: 'mailto:hello@neoragnar.com?subject=RAGNAR%20EA%20-%20Lifetime%20License%20Request',
    },
  },
  {
    id: 'subscription',
    name: 'RAGNAR Subscription',
    price: '$39',
    cadence: 'per month',
    description: 'Keep continuous updates and activate the EA on up to three live MT5 accounts.',
    liveAccounts: 3,
    features: [
      'Up to 3 live MT5 accounts',
      'Continuous updates while subscribed',
      'Access to current major versions',
      'EA package and installation guide',
      'Activation and setup support',
    ],
    updatePolicy:
      'Includes current fixes, improvements, and major-version updates while the subscription remains active.',
    licensePolicy:
      'Licensed to up to three live MT5 accounts while the subscription is active. Access ends when the subscription ends.',
    featured: true,
    cta: {
      label: 'Start subscription',
      href: 'mailto:hello@neoragnar.com?subject=RAGNAR%20EA%20-%20Monthly%20Subscription%20Request',
    },
  },
] as const satisfies readonly EaPlan[]

export const EA_FAQS = [
  {
    question: 'How do I buy RAGNAR EA?',
    answer:
      'Choose a plan and send the pre-addressed email request. You will receive payment instructions directly; the EA package, license, and setup guide are delivered after payment is confirmed.',
  },
  {
    question: 'What does the lifetime license include?',
    answer:
      'It includes ongoing use on one live MT5 account plus updates released for the major version you purchased. A future major version may require a separate purchase.',
  },
  {
    question: 'What happens if I cancel the subscription?',
    answer:
      'Subscription access and its account activations remain valid only while billing is active. Cancelling stops future billing and ends licensed use at the close of the paid period.',
  },
  {
    question: 'Can I move a license to another account?',
    answer:
      'Licenses are bound to live MT5 accounts. Contact support before changing accounts so eligibility can be reviewed and the activation can be updated when appropriate.',
  },
  {
    question: 'What support is included?',
    answer:
      'Email support covers delivery, installation, activation, and basic configuration. It does not include personalized financial advice, account management, or a guarantee of trading results.',
  },
  {
    question: 'Does the EA guarantee profits?',
    answer:
      'No. Automated trading can lose money, market conditions change, and technical failures can occur. Test the EA in a demo environment and choose settings you understand before considering live use.',
  },
] as const satisfies readonly EaFaq[]

export const EA_RISK_COPY = {
  eyebrow: 'RISK NOTICE',
  title: 'Automation does not remove trading risk.',
  summary:
    'RAGNAR EA is software, not a promise of returns. You remain responsible for strategy settings, broker conditions, terminal uptime, position sizing, and every trade placed on your account.',
  disclaimer:
    'Trading leveraged products can result in substantial losses, including the loss of deposited capital. Past or simulated behavior does not predict future results. No performance, profit, or suitability guarantee is made. Use a demo account first and seek independent financial advice if needed.',
} as const satisfies EaRiskCopy
