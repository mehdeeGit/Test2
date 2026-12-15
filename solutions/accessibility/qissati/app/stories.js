/* Qissati ready-made picture stories (Gulf Arabic, English, French).
   Writing rules: short, literal, positive, first person; describe what happens, never order; one idea per page;
   no promises about feelings, no medical claims, no religious rulings (steps only).
   Words that change for a girl or a boy are { m, f }. p = a picture from pics.js; parents swap in their own photos. */
(function () {
  'use strict';

  /* ---------- REVIEW: the one place to record the imam's review of the religious stories ----------
     status: 'pending' until an imam has read the Arabic, English and French wording; then 'reviewed', with the date
     (YYYY-MM-DD) and, if they agree, how they want to be credited (a role is enough, e.g. "an imam in Doha").
     The app shows "These steps are being checked by an imam" while pending, and "Checked by an imam on <date>" after.
     Gulf Arabic wording of every story also needs a native-speaker check (status in ARABIC below). */
  var REVIEW = {
    wudu: { status: 'pending', date: '', by: '' },
    taraweeh: { status: 'pending', date: '', by: '' },
    fasting: { status: 'pending', date: '', by: '' },
    eid: { status: 'pending', date: '', by: '' }
  };
  var ARABIC = { status: 'pending', date: '', note: 'Gulf Arabic wording to be read by a native speaker before launch.' };

  var S = [
    {
      id: 'wudu', faith: true, cover: 'hands',
      title: { en: 'I do wudu', ar: 'أسوّي الوضوء', fr: 'Je fais le wudu' },
      note: { en: 'Simple steps only. For the rules, ask your imam.', ar: 'خطوات بسيطة فقط. للأحكام اسأل إمام المسجد.', fr: "Étapes simples uniquement. Pour les règles, demandez à votre imam." },
      pages: [
        { p: 'wash', t: { en: 'Before I pray, I do wudu.', ar: 'قبل الصلاة، أسوّي الوضوء.', fr: 'Avant de prier, je fais le wudu.' } },
        { p: 'hands', t: { en: 'I say Bismillah. I wash my hands.', ar: 'أقول: بسم الله. وأغسل إيديني.', fr: 'Je dis Bismillah. Je lave mes mains.' } },
        { p: 'mouth', t: { en: 'I rinse my mouth with water.', ar: 'أتمضمض بالماي.', fr: "Je rince ma bouche avec de l'eau." } },
        { p: 'nose', t: { en: 'I put a little water in my nose. Then I blow it out gently.', ar: 'أحط شوية ماي في خشمي، وبعدين أطلّعه بشويش.', fr: "Je mets un peu d'eau dans mon nez. Puis je souffle doucement." } },
        { p: 'face', t: { en: 'I wash my face.', ar: 'أغسل وجهي.', fr: 'Je lave mon visage.' } },
        { p: 'arm', t: { en: 'I wash my arms up to my elbows.', ar: 'أغسل إيديني لين الكوع.', fr: "Je lave mes bras jusqu'aux coudes." } },
        { p: 'head', t: { en: 'I wipe my head and my ears with wet hands.', ar: 'أمسح راسي وأذوني بإيديني المبلولة.', fr: 'Je passe mes mains mouillées sur ma tête et mes oreilles.' } },
        { p: 'feet', t: { en: { m: 'I wash my feet. Now I am ready to pray.', f: 'I wash my feet. Now I am ready to pray.' }, ar: { m: 'أغسل رجولي. الحين أنا جاهز للصلاة.', f: 'أغسل رجولي. الحين أنا جاهزة للصلاة.' }, fr: { m: 'Je lave mes pieds. Maintenant, je suis prêt pour la prière.', f: 'Je lave mes pieds. Maintenant, je suis prête pour la prière.' } } }
      ]
    },
    {
      id: 'taraweeh', faith: true, cover: 'mosque',
      title: { en: 'Going to Taraweeh', ar: 'نروح صلاة التراويح', fr: 'Je vais à la prière de Tarawih' },
      note: { en: 'Add a photo of your own mosque and of who goes with your child.', ar: 'أضف صورة مسجدكم وصورة من يرافق طفلك.', fr: "Ajoutez une photo de votre mosquée et de la personne qui accompagne votre enfant." },
      pages: [
        { p: 'moon', t: { en: 'In Ramadan, people pray Taraweeh at night in the mosque.', ar: 'في رمضان، الناس يصلّون التراويح في الليل في المسجد.', fr: 'Pendant le Ramadan, les gens prient Tarawih le soir à la mosquée.' } },
        { p: 'car', t: { en: 'After iftar, I go to the mosque with my family.', ar: 'بعد الفطور، أروح المسجد مع أهلي.', fr: "Après l'iftar, je vais à la mosquée avec ma famille." } },
        { p: 'shoes', t: { en: 'I take off my shoes and put them on the shelf.', ar: 'أفصخ جوتي وأحطه في الرف.', fr: "J'enlève mes chaussures et je les pose sur l'étagère." } },
        { p: 'rows', t: { en: 'There are many people. They stand close together in rows.', ar: 'في المسجد ناس وايد. يوقفون جنب بعض في صفوف.', fr: 'Il y a beaucoup de monde. Les gens sont debout côte à côte, en rangs.' } },
        { p: 'imam', t: { en: 'The imam reads the Quran in a loud voice.', ar: 'الإمام يقرأ القرآن بصوت عالي.', fr: "L'imam lit le Coran à voix haute." } },
        { p: 'quiet', t: { en: 'If the sound is too loud for me, I can wear my headphones.', ar: 'إذا الصوت عالي عليّ، أقدر ألبس سماعاتي.', fr: 'Si le son est trop fort pour moi, je peux mettre mon casque.' } },
        { p: 'break', t: { en: 'If I need a break, I tell my family. We can sit quietly or go out for a little while.', ar: 'إذا أبي استراحة، أقول لأهلي. نقدر نقعد بهدوء أو نطلع شوي.', fr: "Si j'ai besoin d'une pause, je le dis à ma famille. Nous pouvons nous asseoir au calme ou sortir un moment." } },
        { p: 'home', t: { en: 'When Taraweeh ends, we go home.', ar: 'لمّا تخلص التراويح، نرجع البيت.', fr: 'Quand Tarawih est fini, nous rentrons à la maison.' } }
      ]
    },
    {
      id: 'fasting', faith: true, cover: 'fajr',
      title: { en: 'My first fasting day', ar: 'أول يوم أصوم', fr: 'Mon premier jour de jeûne' },
      note: { en: 'You decide how long your child fasts. Change the words, for example “I fast until Dhuhr”.', ar: 'أنت من يقرّر مدة صيام طفلك. غيّر الكلمات، مثلًا: «أصوم لين الظهر».', fr: "C'est vous qui décidez combien de temps votre enfant jeûne. Changez les mots, par exemple « je jeûne jusqu'à Dhuhr »." },
      pages: [
        { p: 'moon', t: { en: 'Ramadan is a special month. Many people fast.', ar: 'رمضان شهر مميّز. ناس وايد يصومون.', fr: 'Le Ramadan est un mois spécial. Beaucoup de gens jeûnent.' } },
        { p: 'suhoor', t: { en: 'Before Fajr, I eat suhoor and drink water.', ar: 'قبل الفجر، أتسحّر وأشرب ماي.', fr: "Avant Fajr, je mange le suhour et je bois de l'eau." } },
        { p: 'fajr', t: { en: 'At Fajr, early in the morning, my fast starts.', ar: 'مع الفجر، الصبح بدري، يبدأ صيامي.', fr: 'À Fajr, tôt le matin, mon jeûne commence.' } },
        { p: 'clock', t: { en: 'In the day, I do not eat or drink. I may feel hungry. That is okay.', ar: 'في النهار ما آكل ولا أشرب. يمكن أحس بجوع. عادي.', fr: "Pendant la journée, je ne mange pas et je ne bois pas. J'ai peut-être faim. C'est normal." } },
        { p: 'calm', t: { en: 'While I wait, I can rest, read or play quietly.', ar: 'وأنا أنتظر، أقدر أرتاح أو أقرأ أو ألعب بهدوء.', fr: 'En attendant, je peux me reposer, lire ou jouer calmement.' } },
        { p: 'help', t: { en: 'If I feel unwell, I tell Mum or Dad.', ar: 'إذا تعبت، أقول لأمي أو أبوي.', fr: 'Si je ne me sens pas bien, je le dis à maman ou à papa.' } },
        { p: 'maghrib', t: { en: 'At Maghrib, the sun goes down. It is time for iftar.', ar: 'مع المغرب تغيب الشمس. هذا وقت الفطور.', fr: "À Maghrib, le soleil se couche. C'est l'heure de l'iftar." } },
        { p: 'iftar', t: { en: 'We eat dates and drink water together. I fasted today!', ar: 'ناكل تمر ونشرب ماي مع بعض. أنا صمت اليوم!', fr: "Nous mangeons des dattes et buvons de l'eau ensemble. J'ai jeûné aujourd'hui !" } }
      ]
    },
    {
      id: 'eid', faith: true, cover: 'gift',
      title: { en: 'Eid day', ar: 'يوم العيد', fr: "Le jour de l'Aïd" },
      note: { en: 'Add photos of the family you will visit.', ar: 'أضف صور الأهل اللي بتزورونهم.', fr: 'Ajoutez des photos de la famille que vous allez voir.' },
      pages: [
        { p: 'moon', t: { en: 'Eid comes after Ramadan. It is a happy day.', ar: 'العيد يجي بعد رمضان. يوم فرحة.', fr: "L'Aïd arrive après le Ramadan. C'est un jour de fête." } },
        { p: 'dress', t: { en: 'In the morning, I wear my new Eid clothes.', ar: 'الصبح ألبس ثيابي الجديدة للعيد.', fr: "Le matin, je mets mes nouveaux habits de l'Aïd." } },
        { p: 'rows', t: { en: 'We go to the Eid prayer. There are many people. It can be loud.', ar: 'نروح صلاة العيد. فيه ناس وايد. يمكن يكون فيه صوت عالي.', fr: "Nous allons à la prière de l'Aïd. Il y a beaucoup de monde. Il peut y avoir du bruit." } },
        { p: 'family', t: { en: 'We visit family. People say “Eid Mubarak”.', ar: 'نزور الأهل. الناس يقولون: «عيدكم مبارك».', fr: 'Nous rendons visite à la famille. Les gens disent « Aïd Moubarak ».' } },
        { p: 'wave', t: { en: 'People may shake my hand or hug me. I can wave instead if I like.', ar: 'يمكن الناس يسلّمون عليّ أو يحضنوني. إذا أبي، أقدر أأشر بإيدي بدالها.', fr: 'Les gens peuvent me serrer la main ou me faire un câlin. Si je préfère, je peux faire coucou de la main.' } },
        { p: 'gift', t: { en: 'I may get Eidiya, a small gift or some money. I say thank you.', ar: 'يمكن آخذ عيدية، هدية صغيرة أو فلوس. أقول: شكرًا.', fr: "Je peux recevoir l'Eidiya, un petit cadeau ou un peu d'argent. Je dis merci." } },
        { p: 'quiet', t: { en: 'If it is too busy, I can go to a quiet room for a break.', ar: 'إذا المكان زحمة، أقدر أروح غرفة هادية وأرتاح شوي.', fr: "S'il y a trop de monde, je peux aller dans une pièce calme pour faire une pause." } },
        { p: 'home', t: { en: 'At the end of the day, we go home. Eid Mubarak!', ar: 'آخر اليوم نرجع البيت. عيدكم مبارك!', fr: 'À la fin de la journée, nous rentrons à la maison. Aïd Moubarak !' } }
      ]
    },
    {
      id: 'clinic', cover: 'clinic',
      title: { en: 'A visit to the clinic', ar: 'زيارة العيادة', fr: 'Une visite à la clinique' },
      note: { en: 'Add a photo of the real clinic. For a blood test or a vaccine, add a page with what will really happen.', ar: 'أضف صورة العيادة الحقيقية. لتحليل الدم أو التطعيم، أضف صفحة فيها اللي بيصير فعلًا.', fr: 'Ajoutez une photo de la vraie clinique. Pour une prise de sang ou un vaccin, ajoutez une page avec ce qui va vraiment se passer.' },
      pages: [
        { p: 'car', t: { en: 'Today, I am going to the clinic with Mum.', ar: 'اليوم بروح العيادة مع أمي.', fr: 'Aujourd’hui, je vais à la clinique avec maman.' } },
        { p: 'chairs', t: { en: 'First, we wait in the waiting room. I can bring a toy or a book.', ar: 'أول شي، ننتظر في غرفة الانتظار. أقدر آخذ لعبة أو كتاب.', fr: "D'abord, nous attendons dans la salle d'attente. Je peux apporter un jouet ou un livre." } },
        { p: 'nurse', t: { en: 'A nurse calls my name. We go into a small room.', ar: 'الممرضة تنادي اسمي. ندخل غرفة صغيرة.', fr: 'Une infirmière appelle mon prénom. Nous entrons dans une petite pièce.' } },
        { p: 'thermo', t: { en: 'The nurse may weigh me and check my temperature.', ar: 'يمكن الممرضة توزنّي وتقيس حرارتي.', fr: "L'infirmière peut me peser et prendre ma température." } },
        { p: 'stetho', t: { en: 'The doctor listens to my heart with a stethoscope. It can feel cold.', ar: 'الدكتور يسمع قلبي بالسماعة. يمكن تكون باردة.', fr: 'Le médecin écoute mon cœur avec un stéthoscope. Il peut être un peu froid.' } },
        { p: 'breathe', t: { en: 'If I feel worried, I can hold Mum’s hand and take slow breaths.', ar: 'إذا خفت، أقدر أمسك إيد أمي وأتنفس بشويش.', fr: { m: 'Si je suis inquiet, je peux tenir la main de maman et respirer doucement.', f: 'Si je suis inquiète, je peux tenir la main de maman et respirer doucement.' } } },
        { p: 'home', t: { en: 'When the visit is finished, we go home.', ar: 'لمّا تخلص الزيارة، نرجع البيت.', fr: 'Quand la visite est finie, nous rentrons à la maison.' } }
      ]
    },
    {
      id: 'airport', cover: 'plane',
      title: { en: 'At the airport', ar: 'في المطار', fr: "À l'aéroport" },
      note: { en: 'Many airports have a quiet sensory room. At Hamad International Airport in Doha it is called Muzn. Check where it is before you travel, and add a photo.', ar: 'في مطارات كثيرة غرفة هادئة للحواس. في مطار حمد الدولي في الدوحة اسمها «مُزن». تأكد من مكانها قبل السفر، وأضف صورتها.', fr: "Beaucoup d'aéroports ont une salle sensorielle calme. À l'aéroport international Hamad de Doha, elle s'appelle Muzn. Vérifiez où elle se trouve avant de partir, et ajoutez une photo." },
      pages: [
        { p: 'plane', t: { en: 'Soon, I am going on a trip on a plane.', ar: 'قريب بسافر بالطيارة.', fr: 'Bientôt, je pars en voyage en avion.' } },
        { p: 'suitcase', t: { en: 'We take our bags to the airport. The airport is big and busy.', ar: 'ناخذ شناطنا للمطار. المطار كبير وفيه ناس وايد.', fr: "Nous emportons nos valises à l'aéroport. L'aéroport est grand et il y a beaucoup de monde." } },
        { p: 'queue', t: { en: 'We wait in lines. We show our passports and tickets.', ar: 'ننتظر في الطابور. نطلّع جوازاتنا وتذاكرنا.', fr: 'Nous faisons la queue. Nous montrons nos passeports et nos billets.' } },
        { p: 'security', t: { en: 'At security, our bags go through a machine. I walk through a gate.', ar: 'في التفتيش، شناطنا تمر في جهاز، وأنا أمشي من بوابة.', fr: 'Au contrôle, nos sacs passent dans une machine. Je passe sous un portique.' } },
        { p: 'lounge', t: { en: 'The airport has a quiet room. The lights are soft and it is calm.', ar: 'في المطار غرفة هادية. الإضاءة خفيفة والمكان هادي.', fr: "L'aéroport a une salle calme. La lumière est douce et c'est tranquille." } },
        { p: 'play', t: { en: 'I can rest or play there while we wait for our flight.', ar: 'أقدر أرتاح أو ألعب فيها لين يجي وقت الطيارة.', fr: 'Je peux me reposer ou jouer là-bas en attendant notre vol.' } },
        { p: 'seat', t: { en: 'On the plane, I sit in my seat and wear my seatbelt.', ar: 'في الطيارة، أقعد في كرسيي وألبس الحزام.', fr: "Dans l'avion, je m'assois à ma place et j'attache ma ceinture." } },
        { p: 'quiet', t: { en: 'The plane can be loud. I can wear my headphones.', ar: 'صوت الطيارة يمكن يكون عالي. أقدر ألبس سماعاتي.', fr: "L'avion peut faire du bruit. Je peux mettre mon casque." } }
      ]
    }
  ];
  window.QTEMPLATES = S; window.QREVIEW = REVIEW; window.QARABIC = ARABIC;
})();
