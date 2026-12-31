# What agencies told us

These are the answers of people who work with refused visas. These are their words, not our measurements, and the critical ones are here, too.

## Lemon Academy Yurtdışı Eğitim, 29 December 2026

An agency that sends students abroad, also to Ireland. We wrote an email, and an adviser then answered our questions on WhatsApp, in Turkish. The agency allowed us to publish the answers under its name. Greetings and thanks are left out, and so is the name of the adviser.

We told them the idea like this: when a visa is refused, the family gets the refund that the school promised from the agency, without waiting for the school. The school pays the agency later. We also said that it is a trial without real money.

### Our questions

1. How does a refund really work in Ireland after a refused visa, and how long does it usually take?
2. What do students and families suffer from most? Can you share an example without names?
3. Do you see this in other countries, too? In which ones most?
4. Would something like this help you? Would you use it as an agency? If not, what would worry you most, for example paying the refund in advance?

### Their answers

| In Turkish                                                                                                                                                                                                                            | In English                                                                                                                                                                                                                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Çok güzel fikir, tebrikler                                                                                                                                                                                                            | A very nice idea, congratulations                                                                                                                                                                                                                                                     |
| 1\) Red gelince red mektubu ve iade formu okula gidiyor, okul inceleyip iadeyi yapıyor.                                                                                                                                               | After a refusal, the refusal letter and the refund form go to the school. The school checks them and pays the refund.                                                                                                                                                                 |
| 2\) Okulların sözleşmelerinde genelde 60 gün içinde iade yazıyor. İrlanda'daki kural dediğiniz gibi 20 iş günü ama uzadığı oluyor.                                                                                                    | The contracts of the schools usually say a refund within 60 days. The rule in Ireland is 20 working days, as you say, but it sometimes takes longer.                                                                                                                                  |
| 3\) En çok İrlanda'da yaşıyoruz. Malta'da bazı okullarda oluyor, Avustralya'da çok nadir.                                                                                                                                             | We see it most in Ireland. It happens at some schools in Malta, and very rarely in Australia.                                                                                                                                                                                         |
| 4\) Danışmanlık firmaları bu riske girmez, ödenen tutarlar çok büyük.                                                                                                                                                                 | Agencies would not take this risk. The amounts are very large.                                                                                                                                                                                                                        |
| 5\) İadede en çok banka bilgileri problem oluyor. IBAN, isim ya da adres uyuşmayınca para geri dönüyor, okul tekrar göndermek zorunda kalıyor. Yanlış banka bilgisi veren öğrenciler de oluyor.                                       | The biggest problem with refunds is the bank details. When the IBAN, name or address doesn't match, the money comes back, and the school has to send it again. Some students also give wrong bank details.                                                                            |
| İrlanda'da TransferMate'in escrow hesabı var, onu inceleyin isterseniz. Öğrenci parayı oraya ödüyor, vize onaylanana kadar okula geçmiyor. Red gelirse genelde 15 gün içinde iade ediliyor. Projenizde buna odaklanabilirsiniz bence. | In Ireland there is the escrow account of TransferMate, have a look at it if you like. The student pays the money there, and it doesn't go to the school until the visa is approved. After a refusal it is usually refunded within 15 days. I think your project could focus on this. |

### Our second question

**Would it be easier to use if the money paid in advance came from an escrow account like that one, and not from the agency?** The answer was about how fees are paid today:

> Okul ücretleri İrlanda'da zaten okula ödenmesi gerekiyor vize koşulu gereği onun için zaten danışmanlık firmalarına bir şey ödemiyorlar ekstra bir hizmet almazlarsa ekstra hizmetler genelde 100 Euro 200 Euro 300 Euro falan oluyor […]

In English: in Ireland the visa rules already require the fee to be paid to the school. So students pay the agency nothing, unless they take an extra service, and those usually cost about 100, 200 or 300 euros.

They also offered to share the project, and we are staying in touch:

> […] paylaşınca linkini verebilirseniz biz de gruplarımızda falan paylaşırız öğrencilerimizle paylaşırız hani böyle eğer destek olmak ve denemek isteriz

In English: when you publish it, if you can give us the link, we will share it in our groups and with our students. We would like to support it and try it.

### Their reply, 31 December 2026

We showed them how the agency limits its own risk.

> Büyük ücretler için yaptığınız düzenlemeler olumlu görünüyor.

In English: the changes you made for the large fees look positive.

### What we take from it

- **The wait is real.** A rule of 20 working days exists, and it still sometimes takes longer.
- **The school fee doesn't pass through the agency.** So the agency's ready money is its own money, and that is why it must be able to decide its own risk.
- **Bank details matter.** With ArrivalPay, the refund goes to the account written in the promise. That account has to be right from the start, because nobody can change it later.
- **The agency must be able to decide its own risk.** Three things in the contract do this today:
  - It can never lose more than the ready money it puts in, and it can start with a small amount ([code](../contracts/arrivalpay/src/reserve.rs)).
  - It sets a limit for each school ([tests](../contracts/arrivalpay/src/test/limits.rs)).
  - When a school repays, the same money is ready for the next family. After seven days, with the standard times, the school also pays a late fee of 1% ([tests](../contracts/arrivalpay/src/test/payments.rs)).
