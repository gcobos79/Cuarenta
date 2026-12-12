// Ayuda en inglés (V2.80). Misma forma que HELP_ES de index.html: mismos id, mismos ejemplos de cartas.
[
 {id:'jugar',t:'How to play (beginner\'s guide)',subs:[
  {t:'The deck and the goal',x:['The game uses 40 cards: ace, 2 to 7, J, Q and K of the four suits. There are no 8s, 9s or 10s.','Each card is worth its number. The ace is worth 1, the J is worth 8, the Q is worth 9 and the K is worth 10.','The first player to reach 40 points wins.'],ex:[{l:'Cards',c:['A.0','7.1','J.2','Q.3','K.0']}]},
  {t:'Your turn',x:['In each deal, every player gets 5 cards. On your turn you play one card from your hand.','If your card can capture cards from the table, it captures them. If it can\'t, it stays on the table.','When the cards in your hand run out, another deal is dealt. Four deals make a round.']},
  {t:'Capturing by matching',x:['If you play a card with the same value as a card on the table, you capture it.','You also take, in order, one card of each next value as long as they are on the table: after the 5 the 6, then the 7, and so on up to the K.'],ex:[{l:'You play',c:['5.0']},{l:'On the table',c:['5.1','6.2','7.3','2.1']},{l:'You take',c:['5.1','6.2','7.3']}]},
  {t:'Capturing by adding',x:['A card from 2 to 7 can also capture two or more smaller number cards from the table if they add up exactly to its value.','The J, Q and K are never part of a sum.'],ex:[{l:'You play',c:['7.0']},{l:'On the table',c:['3.1','4.2','K.0']},{l:'You take',c:['3.1','4.2']}]},
  {t:'When there are several captures',x:['If your card allows more than one capture, the game shows you the options and you choose the one you prefer.']},
  {t:'Drop, sweep and trio',x:['Drop: with a card of the same value, you capture the card your opponent just played. It\'s worth 2 points.','Sweep: you leave the table empty when you capture. It\'s worth 2 points.','Trio: you have 3 cards of the same value in your hand. You claim it before playing your first card, and it\'s worth 2 points.'],ex:[{l:'Drop: your opponent plays',c:['4.1']},{l:'You play and capture',c:['4.2']},{l:'A trio in your hand',c:['5.0','5.1','5.3']}]}
 ]},
 {id:'puntos',t:'How points are scored',subs:[
  {t:'Points per play',x:['Drop: 2 points. Sweep: 2 points. Trio: 2 points.','If your opponent makes a drop on a card of your claimed trio, they get 4 extra points at the end of the deal.','Four of a kind wins the game immediately.']},
  {t:'Card count',x:['Capturing cards doesn\'t give points by itself. When the 4 deals of a round are over, whoever took more cards scores.','With 20 cards you get 6 points. With 21 or 22 cards, 8. With 23 or 24, 10, and so on, 2 more points every 2 cards.','With fewer than 20 cards there are no points. If both have 20, the 6 points go to whoever didn\'t deal.']}
 ]},
 {id:'opcionales',t:'Optional rules',subs:[
  {t:'38 needs a drop',x:['At 38 points, only a drop gives you the win. Sweeps, trios and the card count no longer score.']},
  {t:'4-point penalty',x:['If the dealer doesn\'t take any card in the first hand, the opponent gets 4 points.']},
  {t:'Where to turn them on',x:['Turn them on in Settings, in the Rules tab, before starting the game. During a game they are locked.']}
 ]},
 {id:'don',t:'Don Barajón and his levels',subs:[
  {t:'The six levels',x:['Don Barajón has six levels: Normal, Advanced, Expert, Legend, Enlightened and Mythic. The higher the level, the more carefully he plays.','At first only Normal is open. In each level you win three cards: bronze with 3 stars, silver with 4 and gold with 5. The Bronze Ace of a level opens the next one. From Legend on, the cards are Don Barajón cards.','In Legend, Don imagines many possible hands for you (without seeing your cards) and calculates each one to the end of the deal. That\'s why he sometimes thinks for up to a second before playing.','Enlightened and Mythic think even more: they judge every move with what they learned from thousands of games, and Mythic also gets to know your way of playing. They don\'t see your cards either.','When you beat him, he invites you to move up to the next level. The level is chosen in Settings before starting.']},
  {t:'His personality',x:['Don Barajón can talk with his teasing, mischievous personality, or in a neutral way. Change it in Settings, in the Preferences tab.']}
 ]},
 {id:'config',t:'Settings and customization',subs:[
  {t:'Your name and your language',x:['Type your name so Don calls you by your name. You can also switch the game between English and Spanish in Settings, in the Preferences tab.']},
  {t:'Voice and sound',x:['You can turn Don\'s voice on or off and turn on the card sound.','During a game only the options highlighted in green can be changed. The rest are locked until the game ends.']},
  {t:'Scoreboard and history',x:['In Settings you can review the history of your games and the log of every play.']}
 ]},
 {id:'dispositivos',t:'Playing on a computer and other devices',subs:[
  {t:'Recommended browser',x:['The game works in the browser of your phone, tablet and computer. Chrome is recommended.']},
  {t:'Install as an app',x:['You can install the game to open it with one tap from your home screen, like an app.','On Android and on a computer, use the install button on this screen.','On iPhone, open the game in Safari, tap the Share button and choose Add to Home Screen.'],install:true},
 ]},
 {id:'compartir',t:'Sharing the game and the message of the day',subs:[
  {t:'Share with your friends',x:['You can invite your friends via WhatsApp, messages, Messenger or email with the Share button. The message is already written for you.'],share:true},
  {t:'The message of the day',x:['Once a day, when you open the game, Don Barajón gives you a tip or a fact about the game. The same message isn\'t repeated within the same week.']}
 ]}
]
