export interface Question {
  id: string
  /** "{name}" is replaced with the subject's name */
  text: string
  spicy: boolean
}

// Add new questions to the END of a list: ids are based on position.
const everyone = [
  "What is {name}'s favorite movie?",
  "What is {name}'s favorite TV show to rewatch?",
  "What is {name}'s go-to comfort food?",
  "What is {name}'s favorite restaurant?",
  "What is {name}'s favorite ice cream flavor?",
  "What is {name}'s favorite season?",
  "What is {name}'s favorite holiday?",
  "What is {name}'s favorite color?",
  "What is {name}'s favorite band or singer?",
  "What song would {name} pick for karaoke?",
  "What is {name}'s favorite snack?",
  "What is {name}'s favorite drink?",
  "What food does {name} refuse to eat?",
  "What pizza topping would {name} choose first?",
  "What is {name}'s favorite animal?",
  "What is {name}'s favorite board game or video game?",
  "What was the first concert {name} went to?",
  "What was {name}'s first job?",
  "What was {name}'s favorite subject in school?",
  "What did {name} want to be as a child?",
  "Where did {name} grow up?",
  "What was the name of {name}'s first pet?",
  "What was {name}'s favorite childhood toy?",
  "What cartoon did {name} love as a kid?",
  "What is {name}'s biggest fear?",
  "What is {name}'s biggest pet peeve?",
  "What is {name} most proud of?",
  "What is {name}'s hidden talent?",
  "What is {name}'s worst habit?",
  "What always makes {name} laugh?",
  "What does {name} do when stressed?",
  "What chore does {name} hate the most?",
  "Is {name} an early bird or a night owl?",
  "How does {name} take their coffee or tea?",
  "What is the first thing {name} does in the morning?",
  "What would {name} do with a totally free Saturday?",
  "Beach, mountains or city: which would {name} choose?",
  "What is {name}'s dream vacation destination?",
  "What is the best trip {name} has ever taken?",
  "If {name} won the lottery, what would they buy first?",
  "If {name} could have any superpower, what would it be?",
  "If {name} could have dinner with anyone, who would it be?",
  "Who would play {name} in a movie about their life?",
  "If {name} could live in any decade, which would it be?",
  "What job would {name} choose if money didn't matter?",
  "What would {name} grab first in a house fire (people and pets are safe)?",
  "How long would {name} last in a zombie apocalypse?",
  "What would {name}'s last meal be?",
  "Would {name} rather be able to fly or be invisible?",
  "Would {name} rather give up cheese or chocolate?",
  "Would {name} rather travel to the past or the future?",
  "What phrase does {name} say way too often?",
  "What app does {name} use the most?",
  "What is {name} most likely to be late for?",
  "What is something {name} always loses?",
  "What is {name}'s most irrational dislike?",
  "Which celebrity did {name} have a childhood crush on?",
  "What fashion choice does {name} most regret?",
  "What skill would {name} love to learn?",
  "What is at the top of {name}'s bucket list?",
]

const couplesOnly = [
  'Where did {name} and their partner first meet?',
  "What was {name}'s first impression of their partner?",
  'What did {name} wear, or eat, on their first date together?',
  'What does {name} think is their partner\'s best feature?',
  "What is {name}'s favorite memory as a couple?",
  "What habit of their partner's drives {name} a little crazy?",
  'Who does {name} think said "I love you" first?',
  'Who does {name} think is the better cook?',
  'Who does {name} think wins most arguments?',
  'What is {name}\'s love language?',
  "What would {name}'s perfect date night look like?",
  'What gift from their partner does {name} treasure most?',
  'What song reminds {name} of their relationship?',
  'Where would {name} most like to retire together?',
  'What small thing can their partner do to make {name}\'s day?',
]

const friendsOnly = [
  'How does {name} remember meeting the group?',
  'Which friend would {name} call at 3 a.m.?',
  'Which friend does {name} think is most likely to become famous?',
  "What is {name}'s role in the friend group?",
  'What is {name} most likely to do at a party?',
  "What is {name}'s favorite memory with friends?",
  'What would {name} be most likely to get arrested for?',
  'What reality show would {name} do best on?',
  'What excuse does {name} use to get out of plans?',
  'What topic could {name} talk about for hours?',
]

const spicyEveryone = [
  "What is {name}'s most embarrassing moment?",
  'Who was {name}\'s first kiss?',
  "What was {name}'s worst date ever?",
  'What is the most rebellious thing {name} did as a teenager?',
  'Has {name} ever gone skinny dipping, and where?',
  "What is {name}'s biggest turn-off?",
  'Which celebrity would {name} most like to kiss?',
  'What is the biggest lie {name} told to get out of trouble?',
]

const spicyCouples = [
  'What outfit does {name} find most attractive on their partner?',
  "Where is {name}'s favorite place to be kissed?",
  'Where is the most daring place {name} has made out?',
  'What instantly puts {name} in the mood for romance?',
]

const build = (prefix: string, texts: string[], spicy = false) =>
  texts.map((text, i): Question => ({ id: `${prefix}${i}`, text, spicy }))

export const questions: Question[] = [
  ...build('a', everyone),
  ...build('c', couplesOnly),
  ...build('f', friendsOnly),
  ...build('sa', spicyEveryone, true),
  ...build('sc', spicyCouples, true),
]
