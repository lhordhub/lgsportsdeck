// Edit the tutorial text here. Put each photo in public/tutorial/ using the file name in `image`.
export interface TutorialStep {
  title: string
  image: string
  intro: string
  steps: string[]
  note?: string
}

export const tutorialSteps: TutorialStep[] = [
  {
    title: 'This short guide shows what to do before your first game.',
    image: '/tutorial/welcome.png',
    intro: '',
    steps: [
      'Link your Google account.',
      'Book a court or join open play.',
      'Pay, then wait for the admin to approve.',
      'Show your permit at the venue.',
    ],
  },
  {
    title: 'How to add your Google account',
    image: '/tutorial/google.png',
    intro: 'You need this before you can book. Booking details are emailed to it.',
    steps: [
      'Tap Settings at the top of the page.',
      'Scroll down to Sign-in methods.',
      'Tap Link Google account and choose your account.',
    ],
    note: 'If you signed up with Google, this is already done.',
  },
  {
    title: 'How to add your fingerprint or face',
    image: '/tutorial/fingerprint.png',
    intro: 'Optional. It lets you sign in without typing your password.',
    steps: [
      'Tap Settings, then scroll to Sign-in methods.',
      'Under Fingerprint / Face, tap Add fingerprint/face.',
      'Follow the prompt on your phone or computer.',
      'Next time, tap the fingerprint button on the sign-in page.',
    ],
    note: 'Do this only on a device you own.',
  },
  {
    title: 'How to register your face',
    image: '/tutorial/face.png',
    intro: 'Optional. The court admin can scan your face instead of a QR code.',
    steps: [
      'Tap Settings and find Face verification.',
      'Tick the box to agree to storing your face data.',
      'Tap Add my face and allow the camera.',
      'Look at the camera, then tap Save my face.',
    ],
    note: 'Only numbers are stored, not a photo. You can delete them anytime.',
  },
  {
    title: 'How to rent a court',
    image: '/tutorial/rent-court.png',
    intro: 'Book a whole court for your group.',
    steps: [
      'Tap Rent a court and choose a court.',
      'Pick the date, start time, hours and sport.',
      'Add paddles or rackets if you need them.',
      'Choose Online payment or Onsite, then tap Send rental request.',
    ],
  },
  {
    title: 'How to join open play',
    image: '/tutorial/open-play.png',
    intro: 'Play in a shared session and pay per player.',
    steps: [
      'Tap Open play and pick a date.',
      'Choose an open session.',
      'Say if you need to rent a paddle.',
      'Choose your payment and send the request.',
    ],
  },
  {
    title: 'How to pay online',
    image: '/tutorial/pay-online.png',
    intro: 'Your booking is not approved until your payment is checked.',
    steps: [
      'Open My bookings and requests (use the Open play requests tab for open play).',
      'Choose a payment account, then scan its QR code or copy the number.',
      'Send the exact amount shown.',
      'Tap Upload receipt screenshot (image, 5 MB or smaller).',
      'Wait for the status to change to Approved.',
    ],
  },
  {
    title: 'How to pay onsite',
    image: '/tutorial/pay-onsite.png',
    intro: 'Prefer to pay at the venue? Choose Onsite when you book.',
    steps: [
      'Send your request with Onsite selected.',
      'Pay at the venue.',
      'The admin approves your booking after receiving the payment.',
    ],
  },
  {
    title: 'How to use your permit',
    image: '/tutorial/permit.png',
    intro: 'Use your registered face or the QR code to enter.',
    steps: [
      'Open My bookings and requests.',
      'Find your approved booking.',
      'If you registered your face, let the admin scan it, or tap Show QR instead.',
      'Without a registered face, show the QR code to the admin.',
    ],
    note: 'Your permit works from 30 minutes before your time.',
  },
  {
    title: 'Cancelling and refunds',
    image: '/tutorial/cancel.png',
    intro: 'You can cancel within 24 hours of booking, before your game starts.',
    steps: [
      'Open the booking in My bookings and requests.',
      'Tap the cancel button.',
      'If you already paid, choose to collect your refund onsite or receive it online.',
    ],
    note: 'The super admin reviews every refund request.',
  },
]
