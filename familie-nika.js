/* =========================================================
   FAMILIE NIKA: resurse pentru „Viața de familie”, în ordinea: greco-catolic, catolic, ortodox. TOATE se deschid în aplicația NIKA (nu în cadre externe):
     site (implicit)  pagina e citită de worker (/reader) și afișată cu interfața NIKA: titluri, text, imagini, audio; linkurile către pagini din aceeași listă se deschid tot aici
     yt               canal YouTube: ultimele videoclipuri, redate în aplicație (/yt-shorts?k=lf&c=@handle)
     ytsearch         căutare YouTube: listă nativă (/fam-search?s=yt), videoclipul se redă în aplicație
     archive          căutare Internet Archive: listă nativă, cartea se citește în aplicație (embed archive.org)
     gbooks           căutare Google Books: listă nativă, fragmentul se citește în aplicație dacă Google permite
   Domeniile de aici trebuie să existe și în worker (READER_SITES). Linkurile spre alte domenii se deschid în browser.
   ========================================================= */
(function () {
  // Emisiunile Praxis (Radio Trinitas, 2014-2019) ale Simonei Ciobanu, din https://patristicpsychology.com/emisiuni/ : [titlu, data, fișier MP3]
  const PX_BASE = "https://praxis.patristicpsychology.com/wp-content/uploads/2021/11/";
  const PX_EPS = [["Abordarea psihologiei patristice","14.03.2014","001-Abordarea-psihologiei-patristice-a-familiei-Psih.-Dr.-Simona-Ciobanu-14.03.2014.mp3"],["Timpul: cum îl pierdem sau cum îl putem câștiga","02.05.2014","002-Timpul-cum-il-pierdem-sau-cum-il-putem-castiga-in-familie-Psih.-Dr.-Simona-Ciobanu-02.05.2014.mp3"],["Despre minciună și formele ei","25.05.2014","003-Despre-minciuna-si-formele-ei-in-familie-Psih.-Dr.-Simona-Ciobanu-25.05.2014.mp3"],["Despre răbdare","15.06.2014","004-Cum-dobandim-rabdarea-in-familie-Psih.-Dr.-Simona-Ciobanu-15.06.2014.mp3"],["Iubirea: patimă sau calea spre desăvârșire","13.07.2014","005-Iubirea-patima-sau-calea-spre-desavarsire-Psih.-Dr.-Simona-Ciobanu-13.07.2014.mp3"],["Divorțul și cum sunt afectați copiii","10.08.2014","006-Divortul-si-cum-sunt-afectati-copii-Psih.-Dr.-Simona-Ciobau-10.08.2014.mp3"],["Despre intimitate și comunicare în cuplu","07.09.2014","007-Despre-intimitate-si-comunicare-in-cuplu-Psih.-Dr.-Simona-Ciobanu-07.09.2014.mp3"],["Importanța și influența educației școlare asupra copiilor","05.10.2014","008-Importanta-si-influenta-educatiei-scolare-asupra-copiilor-Psih.-Dr.-Simona-Ciobanu-05.10.-2014.mp3"],["Libertatea: care sunt limitele și cum o aplicăm","02.11.2014","009-Libertatea-in-familie-care-sunt-limitele-si-cum-o-aplicam-Psih.-Dr.-Simona-Ciobau-02.11.2014.mp3"],["Voința: cum o folosim pentru a ne schimba lăuntric","30.11.2014","010-Vointa-cum-o-folosim-pentru-a-ne-schimba-launtric-Psih.-Dr.-Simona-Ciobanu-30.11.2014.mp3"],["Mărturisirea gândurilor la copii","21.12.2014","011-Marturisirea-gandurilor-la-copii-Psih.-Dr.-Simona-Ciobanu-21.12.2014.mp3"],["Învinovățirea de sine","11.01.2015","012-Invinovatirea-de-sine-Psih.-Dr.-Simona-Ciobau-11.01.2015.mp3"],["Despre judecarea familiei cu trăire creștină","08.02.2015","013-Despre-judecarea-familiei-cu-traire-crestina-Psih.-Dr.-Simona-Ciobanu-08.02.2015.mp3"],["Poziția duhovnicească ideală a bunicilor","01.03.2015","014-Pozitia-duhovniceasca-ideala-a-bunicilor-Psih.-Dr.-Simona-Ciobanu-01.03.2015.mp3"],["Cum să spui NU sau DA","26.04.2015","015-Cum-sa-spui-NU-sau-DA-Psih.-Dr.-Simona-Ciobanu-26.04.2015.mp3"],["Răsfățul la copii","15.11.2015","016-Rasfatul-la-copii-Psih.-Dr.-Simona-Ciobanu-15.11.2015.mp3"],["Optimismul realist","13.12.2015","017-Optimismul-realist-Psih.-Dr.-Simona-Ciobanu-13.12.2015.mp3"],["Formalism și autenticitate","31.01.2016","018-Formalism-si-autenticitatea-in-familie-Psih.-Dr.-Simona-Ciobanu-31.01.2016.mp3"],["Dragostea în familia cu mulți copii","28.02.2016","019-Dragostea-in-familia-cu-multi-copii-Psih.-Dr.-Simona-Ciobanu-28.02.2016.mp3"],["Seducția răului","27.03.2016","020-Seductia-raului-in-familie-Psih.-Dr.-Simona-Ciobanu-27.03.2016.mp3"],["Rezistență și schimbare","24.04.2016","021-Rezistenta-si-schimbare-in-familie-Psih.-Dr.-Simona-Ciobanu-24.04.2016.mp3"],["Despre empatie","29.05.2016","022-Empatia-in-familie-Psh.-Dr.-Simona-Ciobanu-29.05.2016.mp3"],["Frica la adulți și copii","26.06.2016","023-Frica-la-adulti-si-copii-Psih.-Dr.-Simona-Ciobanu-26.06.2016.mp3"],["Distanța intimă între soți","31.07.2016","024-Dinstanta-intima-intre-soti-Psih.-Dr.-Simona-Ciobanu-31.07.2016.mp3"],["Despre suspiciune","28.08.2016","025-Suspiciunea-in-viata-de-familie-Psih.-Dr.-Simona-Ciobanu-28.08.2016.mp3"],["Despre neputință","25.09.2016","026-Neputina-in-viata-de-familie-Psih.-Dr.-Simona-Ciobanu-25.09.2016.mp3"],["Despre timiditate","30.10.2016","027-Timiditatea-in-vata-de-familie-Psih.-Dr.-Simona-Ciobanu-30.10.2016.mp3"],["Despre limite și virtuți","20.11.2016","028-Despre-limite-si-vrtuti-Psih.-Dr.-Simona-Ciobanu-20.11.2016.mp3"],["Conlucrarea psiholog-duhovnic în vindecarea sufletului","27.11.2016","029-Conlucrarea-psiholog-duhovnic-in-vindecarea-sufletului-Psih.-Dr.-Simona-Ciobanu-27.11.2016.mp3"],["Confuzii în iubire","18.12.2016","030-Confuzii-in-iubire-Psih.-Dr.-Simona-Ciobanu-18.12.2016.mp3"],["Despre iubire","25.12.2017","031-Despre-iubire-Psih.-Dr.-Simona-Ciobanu-25.12.2017.mp3"],["Despre esențial","29.01.2017","032-Despre-esental-Psih.-Dr.-Simona-Ciobanu-29.01.2017.mp3"],["Despre uimire","26.02.2017","033-Despre-uimire-Psih.-Dr.-Simona-Ciobanu-26.02.2017.mp3"],["Despre dăruire","26.03.2017","034-Despre-daruire-Psih.-Dr.-Simona-Ciobanu-26.03.2017.mp3"],["Despre înnoire","30.04.2017","035-Despre-innoire-Psih.-Dr.-Simona-Ciobanu-30.04.2017.mp3"],["Despre puritate","28.05.2017","036-Despre-puritate-Psih.-Dr.-Simona-Ciobanu-28.05.2017.mp3"],["Despre bucurie","25.06.2017","037-Despre-bucurie-Psih.-Dr.-Simona-Ciobanu-25.06.2017.mp3"],["Despre relații","30.07.2017","038-Despre-relaii-Psih.-Dr.-Simona-Ciobanu-30.07.2017.mp3"],["Emoțiile","27.08.2017","039-Emotiile-Psih.-Dr.-Simona-Ciobanu-27.08.2017.mp3"],["Responsabilitatea","24.09.2017","040-Responsibilitatea-Psih.-Dr.-Simona-Ciobanu-24.09.2017.mp3"],["Dreptatea","29.10.2017","041-Dreptatea-Psih.-Dr.-Simona-Ciobanu-29.10.2017.mp3"],["Despre curaj","26.11.2017","042-Despre-curaj-Psih.-Dr.-Simona-Ciobanu-26.11.2017-3.mp3"],["Liniștea","31.12.2017","043-Linistea-Psih.-Dr.-Simona-Ciobanu-31.12.2017.mp3"],["Cunoașterea de sine","01.04.2018","044-Cunoasterea-de-sine-Psih.-Dr.-Simona-Ciobanu-01.04.2018.mp3"],["Specialiști din sfera sufletului","15.04.2018","045-Specialisti-din-sfera-sufletului-Psih.-Dr.-Simona-Ciobanu-15.04.2018.mp3"],["Patologii justificate religios","06.05.2018","046-Patologii-justificate-religios-Psih.-Dr.-Simona-Ciobanu-06.05.-2018.mp3"],["Cum folosim imaginația","20.05.2018","047-Cum-folosim-Imaginaia-Psih.-Dr.-Simona-Ciobanu-20-05-2018.mp3"],["Automartirizarea","03.06.2018","048-Automartirizarea-Psih.-Dr.-Simona-Ciobanu-03.06.2018-4.mp3"],["Trauma","17.06.2018","049-Trauma-Psih.-Dr.-Simona-Ciobanu-17.06.2018.mp3"],["Blândețe versus fermitate","29.07.2018","050-Blandete-versus-Fermitate-Psih.-Dr.-Simona-Ciobanu-29.07.2018-1-1.mp3"],["Împrăștierea","26.08.2018","051-Imprastierea-Psih.-Dr.-Simona-Ciobanu-26.08.2018-1.mp3"],["Despre Cuvânt","07.10.2018","052-Despre-Cuvant-Psih.-Dr.-Simona-Ciobanu-07.10.2018-1.mp3"],["Vederea de sine","28.10.2018","053-Vederea-de-sine-Psih.-Dr.-Simona-Ciobanu-28.10.2018.mp3"],["Sfințenia","02.12.2018","054-Sfintenia-Psih.-Dr.-Simona-Ciobanu-02.12.2018-.mp3"],["Disciplina sufletească","30.12.2018","055-Disciplina-sufleteasc-Psih.-Dr.-Simona-Ciobanu-30.12.2018-1.mp3"],["Nașterea lăuntrică","27.01.2019","056-Naterea-luntric-Psih.-Dr.-Simona-Ciobanu-27-01-2019-1.mp3"],["Dependența de iluzie","24.02.2019","Viata-de-familie-24-02-2019-Dependenta-de-iluzie-Psih-Dr.-Simona-Ciobanu.mp3"]];
  const FP = "https://www.fatherpeffley.org/audios/";
  const PEFF = [["The Catholic Family", "Părintele Peffley", FP + "4000%20The%20Catholic%20Family.mp3"], ["Seven Qualities of a Happy Marriage", "Părintele Peffley", FP + "4001%20Seven%20Qualities%20of%20a%20Happy%20Marriage.mp3"], ["Help Your Child Become Holy", "Părintele Peffley", FP + "4002%20Help%20Your%20Child%20Become%20Holy.mp3"], ["Advice for Catholic Parents", "Părintele Peffley", FP + "4005%20Advice%20for%20Catholic%20Parents.mp3"], ["Practical Ways to Strengthen the Family", "Părintele Peffley", FP + "4028%20Practical%20Ways%20to%20Strengthen%20the%20Family.mp3"]];
  const VA = "https://www.vatican.va/content/";
  // Filmele de pe https://watch.ewtn.co.uk/movies : [id, titlu]; pagina filmului e /movies/<id>
  const FILM_BASE = "https://watch.ewtn.co.uk/movies/";
  const FILMS = [["33b68018-7f5a-4b1b-bef4-d85aef93c98b","Called"],["4340302e-7843-4b71-a7a6-81c39a642715","Exile of Mary Magdalene"],["701d0f9e-2508-43f8-8fe8-319ce9eb020c","The Miracle Box"],["e2d64236-e98b-47a3-b7a7-bec6c5d0e363","Enthronement to the Sacred Heart of Jesus"],["a92d766c-88b0-4728-9ef4-68803fb1ed1d","Stations of the Cross Presented By Comunita Cenacolo"],["7322022c-e2df-4787-9ca0-d9d2c9390c34","The Road to Urakami: The Twenty-Six Martyrs of Japan"],["1f08bc86-ccf5-4904-9f62-8e94d3da71bb","Alive in Christ - The Eucharistic Martyrs"],["83e9ccf7-6574-44a2-bba8-932f372b0439","Saint Bridget of Sweden"],["a874ec88-f4c6-4e0e-9936-922822258cf4","A Conversation With Francis on Vices and Virtues"],["7ff9fae8-5b64-4830-9b89-080c1b0ce9ad","A Marvelous Gift"],["02143e5a-90c4-4a8f-ae1b-01b1ed3f783f","A Miracle in Lanciano"],["d4132b8f-2f28-4c15-ad48-fcaf1ff093e0","A Wolf in Sheep's Clothing II - The Gender Agenda"],["c19c7b7d-ab06-48bf-b857-8fe8e2c25b30","An Ordinary Martyr - The Life and Death of Blessed Stanley Rother"],["b3733f6c-34f7-478a-b2ee-36ea66ad81eb","Armed with Faith"],["82f49f7f-5ccb-4b1a-8e67-c4cab01f1ba6","Along the Border"],["a868d1b4-d729-4d3b-9d07-5da616957e4e","An American Apparition - Our Lady of Good Help"],["65366acc-78e0-4ca4-8f8d-5c07ece75893","Archbishop Fulton J. Sheen - Servant of All"],["da9681e9-78f1-416a-9945-99b23eb8f45d","Armenia's Christians"],["4cabcc72-0dd6-4035-961d-8f74e5b4749a","Beatification of Venerable Father Stanley Rother"],["a2542713-5035-41e6-bd03-8e00ae22a33d","Before He Was Pope - The Interview"],["1a6a6b48-bdfa-4b39-9cbc-74e501fa570d","Bernadette the Musical and Interview"],["866ae4e4-c579-4532-884a-0dc8a7ba629a","Blessed - The Martyrs of Compiegne"],["16d81226-fb0e-4b8f-9cd4-a04e1a0dc2ad","Bravery Under Fire"],["32d7b247-bf14-4bc8-8006-c033f914dbb6","Beyond the Machine- Josef Pieper and the Challenge of AI"],["8c337f27-7e1f-4543-ad93-149f9b5ee9f4","Built on Faith: The Church of the Holy Sepulchre"],["f30117f9-bec5-42b1-9076-1dfdeea8689a","Called and Chosen - Father Vincent R. Capodanno"],["45fb41a2-6bf9-4193-86f3-9aa257c4f507","Chiara Lubich- Love Conquers All"],["1b182667-cf43-43ca-ace6-4a1129396c3f","Christ Contemplated"],["49ad9d9b-1560-46ca-9c8a-384774c35a94","Christendom"],["b60e4582-c6d2-4d24-82a3-0466bb84c73c","Carrying the Cross to California – The Founding of the Western Dominican Province"],["f2961d4c-cd8e-4a78-aeac-7029a3b5eed1","Catholic Aid To Syria's Refugees"],["c2f2f048-6c35-4e2c-b2cc-cf5dc878b32d","Champions of Faith- The Bases of Life"],["4d69a161-fe15-46b7-a9e4-25962288cb0c","Christians in Turkey"],["513461d9-c41a-4849-9d80-f046ff6918a5","Dying Without Fear"],["2aa35bf5-0a15-4ff5-b634-5d0c0f1dcbd3","Explore with the Miracle Hunter"],["850c8554-f884-40f8-b618-f180a905f890","Father McGivney: A Priest for Our Time"],["9218d69f-b98b-4d50-be1f-79af2d467b1f","Fertile Soil Africa"],["17387d0f-bad4-4cae-b02e-79cec229a854","Fifty Years of Thorns and Roses"],["0993c2ba-328b-4c03-ba47-a4ddeb7089b6","Fr. Stanley Rother – American Martyr"],["fee95055-24f4-441a-9ed2-8bda2ae6cce7","Friar Alessandro- A Voice for Eternity"],["1a83db95-7e81-47fe-9544-8d2e174229e5","Faith of Our Fathers"],["df6851c8-0bdf-4795-be00-126897870e90","Faith on the Frontier"],["77874b51-dd03-46f0-a2a2-f9c4e08a97aa","Father James E. Coyle - Life and Legacy"],["8425a280-f7b0-4ac8-b8e8-2cb2306c3bb5","Fearfully and Wonderfully Made"],["7d92baed-0f13-479b-addb-544acac85224","Fit Shepherds"],["99c60962-baad-4135-8f2e-2d009eb85f5c","From Mohammad to Jesus- The Nikki Kingsley Story"],["c4bf24df-0ae0-4b64-9c88-517d9988c2b9","Gerard Manley Hopkins, Priest- Poet"],["c8252db6-945c-4e21-b66c-2d732a04a5fb","Gotland - An Opening to the Sacred"],["a11961d6-befb-4e56-99ee-ae8ca3c213c9","Gregorian Chant - The Music of the Angels"],["4972a3dd-9ba0-446d-9132-21e90ab633ed","Great Sermons - St. Justin Martyr"],["11753367-f4cb-4737-a15e-6e19a98fb1c6","Hope - Our Lady of Knock"],["8e63418e-74ee-4433-ab55-f0436d9d8938","His Body and Blood- Franciscan Saints on the Eucharist"],["87bb30c6-2c01-4a50-b750-f3abc4b58f83","I Am Standing For Life"],["960ed050-fd1e-46db-8ba6-37f035e8dcb7","I Forgive with Immaculee Ilibagiza"],["2f7c066b-b87c-4f0b-8e53-5b19d0c7005c","I Shall Serve You- The Life of Saint Camillus of Lellis"],["1c6b0550-f72b-4bf7-bb95-58238d268252","I am with You - A Documentary of Carlo Acutis"],["74d96d2d-6d2f-4e3d-bb5a-415731d5071a","I in Them and You in Me - The Sacrament of the Eucharist"],["4cd964a1-4c17-4583-9e1a-10eeb6404f7e","Jordan's Christians-People of the Holy Land"],["55e3d84e-3b6d-4a33-a974-e647c5515bae","Kibeho: Listen, My Children"],["fe0fcbb2-d3e0-4fb1-9a16-beffd910b59b","Life Journey with Shawn Carney"],["42fa2bc4-7722-426b-a5a6-19382c875eee","Miracles of Padre Pio"],["33cb5d0d-852f-46dd-b60a-e203ae2cf35f","Mother - Our Lady of the Pillar"],["47290d59-3d86-4d55-9efc-650d6505f81f","Mother Angelica: Her Life and Legacy"],["d2684f3c-69f9-4415-ba4c-9cc1994211b0","My Highway to Heaven- Carlo Acutis and the Eucharist"],["afba40be-be7c-49ad-bf4e-c5fd51ae39ed","Magazine and the Miracle - Finding Father Kapaun"],["02f81fd6-9c2a-440f-ab16-342c17d7df70","Miracles of Lourdes"],["d501020b-0871-411d-bfb9-4fcdcd8b062c","Miracles of Roses"],["b628cf3e-bb26-4ded-b43e-265dc30219c4","Mother Angelica- 10 Years Later"],["adacb75a-5be9-4350-899f-7631cdb8e8b5","November Song"],["0e6b3f0a-8cc2-47dd-92c1-7369ff2e4d34","One Flesh"],["727b9ace-0085-4e46-9f52-e2de2733a8b8","Paths of Edith Stein: Fr. Mitch Pacwa's Investigation"],["ff51574c-d74b-4ebb-95c7-9f7ce1dae8a6","Permission: The Life and Legacy of Fr. Bob Bedard"],["49cb828b-ed91-466d-a22f-3c98c78fc9c4","Pilgrim - Let Not Your Heart Be Troubled"],["3052a8b3-f829-4646-b52f-9370c8b25540","Pray - The Story of Patrick Peyton"],["0d36578c-4ddf-4fba-8391-a9bcdba05e30","Purgatory - The Forgotten Church"],["e25c42a1-94bc-4dc8-ad5c-3f72dc1ec199","Radiating Joy - The Michelle Duppong Story"],["1ca92b4a-0046-4adb-80b3-de1d551d530c","Reborn"],["cc8e06cc-2105-477a-9d63-88ddc5e36666","Respite at Christmas"],["55f68e28-a25c-42e0-ab50-32fe630a2886","ROE Canada- The True North in a Post-Roe World"],["4e25f055-3118-44d3-b305-3f66aae00712","Rise Again: An Easter Symphony"],["6f41d846-a179-4694-a664-fe68ac2e1bdc","Saint Benedict of Nursia"],["825b5b25-d7e9-47fd-b963-0a2195347471","Saint Dominic- Speaking with God and of God"],["d0a3d35b-ee89-4189-b95f-8e119802ca86","Saint Francis Xavier - To the Ends of the Earth"],["cbc7255e-7537-4c1d-946d-21825e534b3c","Saint Francis Xavier and the Church in Japan"],["dc594e62-c3c2-4d5f-8086-520af2d3b3cf","Saint John Vianney- Confessor of Souls"],["5d41509b-739f-45f4-9e32-5d18a19e7cd6","Saint Joseph the Worker"],["1d923769-0d89-440c-91dc-9d1d9a25f568","Saint Martin De Porres (Telefilm)"],["076801b3-d89c-4751-8224-e7b6284a40d0","Saint Pio of Pietrelcina- Man of Hope and Healing"],["a831c1ca-3c27-4f46-914e-08c6e4bdc277","Saint Rose of Lima"],["dd57fbf9-e2d6-43be-bfc7-4229f715ef03","Saint Teresa of the Andes"],["0330de91-3daa-422e-bb47-a444cc56929f","Servant of All"],["3d407b04-6a89-4796-9b74-b5aaa06ca5a0","St. Joseph: Patron of a Happy Death"],["ba336fec-d7a6-47ac-a92b-f84ef9ef97c7","St. Margaret Clitherow - The Marriage of the Lamb"],["e194814f-f1b4-4083-80da-7280d0c61f45","St. Paul the Apostle- Burning for Christ"],["14eed00e-3238-402e-91b8-9136b1cbaa4d","Story of Walsingham - A Theological Reading"],["fc6d4bf0-eabc-442d-b470-d4696d0296af","Saint Catherine Labouré– A Silent Herald of Love"],["b677e660-808f-42b7-9305-3443f8ac9937","Saint Luke the Evangelist"],["61cb77d9-7656-424a-89d8-1adb633adb11","Saint Patrick: The Hidden Years"],["8dd003e5-3891-460a-9e84-f793112e3157","Saint Peter Claver - Slave of the Slaves"],["1e48de76-26d7-4412-b156-43ff32afa185","Sighs Too Deep for Words"],["3ec2472e-613b-412c-b260-70a5702f45c8","Solemn Vespers From St. Patrick's Cathedral"],["c09c7e4e-a9c2-4c21-897c-6783b2a14d09","Speak of the Devil - Spiritual Warfare"],["b53624d3-c285-40eb-a341-0198be90cede","St. Catherine of Siena"],["62941bf7-89c2-4d04-bb7a-3ed3f9b80f3e","Stigmata"],["5a347984-e1e7-44fd-89c8-b6c3340cb8f6","Syria's Christian Exodus"],["bc900694-df71-4c92-87f8-508587e286e5","The EWTN Family Christmas Special"],["1b9e4f52-89d1-4687-b893-3bde2b6e4601","The Five Priests"],["85bd9dcb-6a10-4684-959e-2eeffcadf1f8","The Knight"],["c95cfb18-cfd9-4e4f-9d61-cfe170993e93","The Last Appeal"],["6a365808-10f4-4b2e-b335-a6d54f9a5bf2","The Prophet of Lake Como- Fr. Romano Guardini on Technology and Culture"],["d4ebbf89-73d0-49c0-80d1-d29f4708fc11","The Story of Saint Brigid of Ireland"],["acd32bd9-b25d-445b-b92e-be6bd64b1540","The Word Was Made Flesh"],["9c219bc0-2f74-48ca-aa9c-6fa284e93133","Thomas More- The Trial and Death of a Leading Citizen"],["e9078ff1-1a65-4a70-8b0e-cf6c989f759e","The Cure of Ars"],["ef4c710f-e64b-41ce-b97e-5f076901853b","The Dating Project"],["bf8bce6b-e281-47fe-8837-259f0b40e0e6","The Holy Winding Sheet - Exploring the Shroud of Turin"],["fd917463-6aa0-439e-81da-8291911e7785","The Kingdom Within - The Way of the Desert Fathers"],["7320281d-5c94-4af2-9911-0c268e01ab45","The Life of St. Margaret of Castello"],["e4f17c81-833b-4483-a7ae-d49205bb420f","The Matter of Life"],["e103c9af-85e3-4f53-8c16-2288fa74863d","The Message of Fatima"],["b0063888-cec5-48b3-815c-e597cd4d5605","The Message of Lourdes"],["29923e54-bb93-4931-b3e7-79733b2d2f33","The Passion of Saint Edmund Campion"],["d5e0fe94-cfad-42b3-82e5-7b53d13553ed","The Real Presence: The Mass"],["0e93ca76-ed23-4596-9279-44120be3bc7c","The Reformation"],["5f69f9dc-7693-4c27-9b8e-f14984f93d3c","The Shroud of Turin"],["80586bf3-3830-46c1-961b-f88f44ae1672","The Unfinished Symphony"],["53d930be-5144-4a00-958b-15b9f33adf51","The Way of St. Cuthbert"],["2e6777b9-3832-4560-b314-4915cfaef2c0","They Might Be Saints - Fr. Dolindo Ruotolo"],["84184e12-96dd-47c4-8828-3bf4a823a9cc","Thou Shalt Love"],["c426aa5c-284c-4484-ad18-b6320b2ea324","To the Top - Pier Giorgio Frassati"],["da625fed-0be1-42cb-9ebb-c01d09532b5b","Unleash the Gospel- In Detroit"],["a6a74830-b5b4-4489-9f38-c3cb0706556c","Voice of the Pastor"],["c858fc89-4984-40d2-a2fd-d060fe7689d0","Vulnerable-The Euthanasia Deception"],["72de73d4-e2be-4edb-96fb-fd3b12c3ff73","Vianney Speaks"],["bb4e2162-7f9e-44ab-9915-00fe6cd442f6","Voices of the Persecuted: Nineveh's Christians in Exile"],["305b06f9-4765-46bf-8f17-884f4830a105","Walking with Baraga - The Joe Gregorich Story"],["3c304dfb-ba4f-4e79-9ecd-b9f4f8cb6986","Zero AD Roundtable"],["863cd673-b59c-4556-96ca-4e69511f1816","Adore Him: He Is Here"]];
  const filmById = id => FILMS.find(f => f[0] === id);
  const SECTIONS = [
    { id: "emisiuni", t: "Emisiuni video: se redau una după alta", items: [
      { id: "casa-yt", t: "Casă pe Piatră: episoade video", d: "Podcast creștin despre credință, familie și cuplu. Apeși play și merge de la sine; poți da Următorul / Anterior.", k: "chan", u: "https://www.youtube.com/@casapepiatra", ch: { name: "Casă pe Piatră", handle: "@casapepiatra", group: "Casă pe Piatră" } },
      { id: "patristic-yt", t: "Patristic Psychology: video pe YouTube", d: "Canalul asociației pe YouTube. Redare non-stop, cu Următorul / Anterior.", k: "chan", u: "https://www.youtube.com/channel/UCdiOMfUBnUDTUppmMaIA8qA/videos", ch: { name: "Patristic Psychology", handle: "UCdiOMfUBnUDTUppmMaIA8qA", group: "Patristic Psychology" } },
      { id: "maria-tv", t: "Maria TV România", d: "Canalul de YouTube al Maria TV România, în română. Redare non-stop.", k: "chan", u: "https://www.youtube.com/@mariatvromania", ch: { name: "Maria TV România", handle: "@mariatvromania", group: "Maria TV" } },
      { id: "kofc", t: "Knights of Columbus (engleză)", d: "Familie și căsătorie, în engleză. Redare non-stop.", k: "chan", u: "https://www.youtube.com/@knightsofcolumbus", ch: { name: "Knights of Columbus", handle: "@knightsofcolumbus", group: "Knights of Columbus" } },
      { id: "ewtn-yt", t: "EWTN (engleză)", d: "Filme și emisiuni catolice, în engleză. Redare non-stop.", k: "chan", u: "https://www.youtube.com/@EWTN", ch: { name: "EWTN", handle: "@EWTN", group: "EWTN" } },
      { id: "ascension", t: "Ascension Presents (engleză)", d: "Familie și parenting, în engleză. Redare non-stop.", k: "chan", u: "https://www.youtube.com/@AscensionPresents", ch: { name: "Ascension Presents", handle: "@AscensionPresents", group: "Ascension" } }
    ] },
    { id: "audio", t: "Emisiuni și cărți audio", items: [
      { id: "patristic-audio", t: "Patristic Psychology: emisiuni (Simona Ciobanu)", d: "57 de emisiuni despre viața de familie, de la Radio Trinitas (2014-2019). Apeși play și merg una după alta; poți da Următorul / Anterior.", k: "audio", u: "https://patristicpsychology.com/emisiuni/", base: PX_BASE, eps: PX_EPS },
      { id: "peffley", t: "Familia catolică: conferințe audio (engleză)", d: "Cinci conferințe ale Părintelui Peffley: familia catolică, căsnicia fericită, copiii spre sfințenie, sfaturi pentru părinți.", k: "audio", u: "https://www.fatherpeffley.org/", base: "", eps: PEFF, chkEach: true },
      { id: "radiomaria", t: "Radio Maria România", d: "Emisiuni și ascultare online. Se deschide în browser.", k: "ext", u: "https://www.radiomaria.ro/", chk: 1 },
      { id: "radiomaria-live", t: "Radio Maria: ascultă online", d: "Radioul în direct. Se deschide în browser.", k: "ext", u: "https://www.radiomaria.ro/asculta/", chk: 1 },
      { id: "cts-audio", t: "CTS Audio: cărți audio catolice gratuite", d: "Biblioteca audio gratuită a Catholic Truth Society (engleză). Se deschide în browser.", k: "ext", u: "https://www.ctsbooks.org/more-from-cts/cts-audio/", chk: 1 }
    ] },
    { id: "video-ro", t: "Căutări video în română", items: [
      { id: "s-maria", t: "Maria TV: emisiuni despre familie", d: "Rezultate YouTube, redate în aplicație.", k: "ytsearch", q: "Maria TV Romania familie catolica", u: "https://www.youtube.com/results?search_query=Maria+TV+Romania+familie+catolica" },
      { id: "s-radiomaria", t: "Radio Maria: familie și căsătorie", d: "Rezultate YouTube, redate în aplicație.", k: "ytsearch", q: "Radio Maria Romania familie casatorie", u: "https://www.youtube.com/results?search_query=Radio+Maria+Romania+familie+casatorie" },
      { id: "s-gc-conf", t: "Greco-catolici: conferințe despre familie", d: "Rezultate YouTube, redate în aplicație.", k: "ytsearch", q: "greco catolic familia crestina conferinta", u: "https://www.youtube.com/results?search_query=greco+catolic+familia+crestina+conferinta" },
      { id: "s-gc-marturii", t: "Greco-catolici: mărturii despre viața de familie", d: "Rezultate YouTube, redate în aplicație.", k: "ytsearch", q: "greco catolic viata de familie", u: "https://www.youtube.com/results?search_query=greco+catolic+viata+de+familie" }
    ] },
    { id: "video-en", t: "Filme și conferințe (engleză)", items: [
      { id: "v-faustina", t: "My Catholic Family: Sfânta Faustina", d: "Episod din serialul animat My Catholic Family.", k: "yt1", vid: "b8g-6GswNbY", u: "https://www.youtube.com/watch?v=b8g-6GswNbY", chk: 1 },
      { id: "v-postchr", t: "The Catholic Family in a Post-Christian World", d: "Conferință despre familia catolică în lumea de azi.", k: "yt1", vid: "V2_fVfgVpRg", u: "https://www.youtube.com/watch?v=V2_fVfgVpRg", chk: 1 },
      { id: "v-foundation", t: "Marriage: The Foundation of the Family", d: "Conferință despre căsnicie ca temelie a familiei.", k: "yt1", vid: "uwGiU68Rnyo", u: "https://www.youtube.com/watch?v=uwGiU68Rnyo", chk: 1 },
      { id: "s-staying", t: "Staying Together: Families Praying Together", d: "Rezultate YouTube (Family Theater), redate în aplicație.", k: "ytsearch", q: "Family Theater Staying Together Families Praying Together", u: "https://www.youtube.com/results?search_query=Family+Theater+Staying+Together+Families+Praying+Together" },
      { id: "e-dating", t: "The Dating Project (film, EWTN)", d: "Film EWTN. Se deschide în browser.", k: "ext", u: "https://watch.ewtn.co.uk/", chk: 1 },
      { id: "e-pray", t: "PRAY: The Story of Patrick Peyton", d: "Filme Family Theater. Se deschide în browser.", k: "ext", u: "https://www.familytheater.org/projects/feature-films", chk: 1 },
      { id: "e-case", t: "The Case for Marriage (serie EWTN)", d: "Serie video. Se deschide în browser.", k: "ext", u: "https://watch.ewtn.co.uk/series/b9e2ae46-f018-4dd0-81d8-a412bbf488a3", chk: 1 },
      { id: "e-heart", t: "At the Heart of Relationships (serie EWTN)", d: "Serie video. Se deschide în browser.", k: "ext", u: "https://watch.ewtn.co.uk/series/29a6e93e-6a7e-42b2-af00-8240849a9712", chk: 1 },
      { id: "e-springs", t: "Springs of Love: familii și adopție (EWTN)", d: "Serie video. Se deschide în browser.", k: "ext", u: "https://watch.ewtn.co.uk/series/6c4b59f7-bece-45c7-be5d-dbe0b71d1e3d", chk: 1 },
      { id: "e-mcf", t: "My Catholic Family (serial animat, EWTN)", d: "Serialul animat. Se deschide în browser.", k: "ext", u: "https://www.ewtn.com/tv/shows/my-catholic-family", chk: 1 }
    ] },
    { id: "texte-ro", t: "Texte și cărți în română", items: [
      { id: "amoris-ro", t: "Amoris laetitia (română)", d: "Exortația apostolică a Papei Francisc despre iubirea în familie. Se citește în aplicație.", k: "site", u: VA + "francesco/ro/apost_exhortations/documents/papa-francesco_esortazione-ap_20160319_amoris-laetitia.html", chk: 1 },
      { id: "cbc-ro", t: "Catehismul Bisericii Catolice: familia (română)", d: "Capitolul despre porunca a patra, familia. Se citește în aplicație.", k: "site", u: "https://www.vatican.va/archive/catechism_ro/index_new/p3s2c2a6_ro.htm", chk: 1 },
      { id: "bru-planul", t: "BRU: Planul lui Dumnezeu pentru căsătorie și familie", d: "Întrunire spirituală interconfesională, Oradea. Se deschide în browser.", k: "ext", u: "https://www.bru.ro/oradea/planul-lui-dumnezeu-pentru-casatorie-si-familie-intrunire-spirituala-interconfesionala/", chk: 1 },
      { id: "bru-cluj", t: "BRU: Întâlnirea familiilor din Eparhia Cluj-Gherla", d: "Anul Familiei. Se deschide în browser.", k: "ext", u: "https://www.bru.ro/cluj-gherla/intalnirea-familiilor-din-eparhia-de-cluj-gherla-in-anul-familiei-leagan-al-vietii/", chk: 1 },
      { id: "galaxia", t: "Editura Galaxia Gutenberg", d: "Editură catolică. Se deschide în browser.", k: "ext", u: "https://www.galaxiagutenberg.ro/", chk: 1 },
      { id: "viata-cr", t: "Editura Viața Creștină", d: "Editură catolică. Se deschide în browser.", k: "ext", u: "https://www.viata-crestina.ro/", chk: 1 }
    ] },
    { id: "texte-en", t: "Texte și documente în engleză", items: [
      { id: "amoris-en", t: "Amoris laetitia (engleză)", d: "Text integral. Se citește în aplicație.", k: "site", u: VA + "francesco/en/apost_exhortations/documents/papa-francesco_esortazione-ap_20160319_amoris-laetitia.html", chk: 1 },
      { id: "amoris-pdf", t: "Amoris laetitia (PDF)", d: "Versiunea PDF. Se deschide în browser.", k: "ext", u: VA + "francesco/en/apost_exhortations/documents/papa-francesco_esortazione-ap_20160319_amoris-laetitia.pdf", chk: 1 },
      { id: "fc-en", t: "Familiaris consortio (text integral)", d: "Ioan Paul al II-lea, 1981. Se citește în aplicație.", k: "site", u: VA + "john-paul-ii/en/apost_exhortations/documents/hf_jp-ii_exh_19811122_familiaris-consortio.html", chk: 1 },
      { id: "letter-couples", t: "Letter to Married Couples (Papa Francisc)", d: "Scrisoare pentru Anul Familiei. Se citește în aplicație.", k: "site", u: VA + "francesco/en/letters/2021/documents/20211226-lettera-sposi-anno-famiglia-amorislaetitia.html", chk: 1 },
      { id: "fym", t: "For Your Marriage (USCCB)", d: "Resurse pentru căsnicie. Se deschide în browser.", k: "ext", u: "https://www.foryourmarriage.org/", chk: 1 },
      { id: "fotf-m", t: "Focus on the Family: Marriage", d: "Se deschide în browser.", k: "ext", u: "https://www.focusonthefamily.com/marriage/", chk: 1 },
      { id: "fotf-p", t: "Focus on the Family: Parenting", d: "Se deschide în browser.", k: "ext", u: "https://www.focusonthefamily.com/parenting/", chk: 1 }
    ] }
  ];

  // Catehismul (audio): afișat în folderul Cărți audio
  const CATSEC = { t: "Catehismul Bisericii Catolice (audio)", items: [
    { id: "cat-year", t: "Catehismul într-un an (Pr. Mike Schmitz)", d: "Catehismul Bisericii Catolice citit și explicat, câte puțin pe zi, în engleză. Redare non-stop.", k: "chan", u: "https://www.youtube.com/@TheCatechismInAYear", ch: { name: "The Catechism in a Year", handle: "@TheCatechismInAYear", group: "Catehismul într-un an" } },
    { id: "s-cat-en", t: "Catehismul Bisericii Catolice: carte audio (engleză)", d: "Rezultate YouTube, redate în aplicație.", k: "ytsearch", q: "Catechism of the Catholic Church audiobook", u: "https://www.youtube.com/results?search_query=Catechism+of+the+Catholic+Church+audiobook" },
    { id: "s-cat-ro", t: "Catehismul Bisericii Catolice: audio (română)", d: "Rezultate YouTube, redate în aplicație.", k: "ytsearch", q: "Catehismul Bisericii Catolice audio", u: "https://www.youtube.com/results?search_query=Catehismul+Bisericii+Catolice+audio" },
    { id: "s-cat-comp", t: "Compendiul Catehismului Bisericii Catolice: audio", d: "Rezultate YouTube, redate în aplicație.", k: "ytsearch", q: "Compendiul Catehismului Bisericii Catolice audio", u: "https://www.youtube.com/results?search_query=Compendiul+Catehismului+Bisericii+Catolice+audio" }
  ] };
  const ALL = []; SECTIONS.concat([CATSEC]).forEach(s => s.items.forEach(i => { i.k = i.k || "site"; ALL.push(i); }));
  const byId = id => ALL.find(i => i.id === id);
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch (e) { return ""; } };
  const ytOk = h => /^@[\w.\-]{3,60}$/.test(h || "");
  const BADGE = { site: "în aplicație", yt: "video în aplicație", ytsearch: "căutare în aplicație", archive: "cărți în aplicație", gbooks: "cărți în aplicație", chan: "video non-stop în aplicație", shorts: "shorturi în aplicație", audio: "audio în aplicație", ext: "se deschide în browser", yt1: "video în aplicație" };

  let ov = null, open = false, gen = 0;
  const stack = [];            // vederi deschise (ultima = cea afișată)
  const rcache = new Map();    // pagini citite deja (înapoi = instant)

  function filmeHtml() {
    return `<div class="fam-fq"><input type="search" id="fam-fq" data-keep placeholder="Caută un film…" autocomplete="off" aria-label="Caută un film"></div><p class="fam-fn">${FILMS.length} de filme (engleză), de la EWTN. Apeși pe film ca să-l vezi în aplicație.</p><div class="fam-list" id="fam-films">${FILMS.map(f => `<div class="fam-rw" data-ft="${esc(f[1].toLowerCase())}"><button type="button" class="fam-row fam-frow" data-fam-film="${esc(f[0])}"><span class="fam-poster"><img src="/film-img/${esc(f[0])}" loading="lazy" decoding="async" alt=""></span><span class="fam-tx"><b>${esc(f[1])}</b><em>film · EWTN</em></span></button><button type="button" class="fam-shbtn" data-fam-shf="${esc(f[0])}" aria-label="Distribuie: ${esc(f[1])}" title="Distribuie">${SHICON}</button></div>`).join("")}</div>`;
  }
  // ---------- Cărți audio (LibriVox): lista vine de la serverul NIKA (/lv-books); capitolele se iau la deschiderea cărții
  let LV = null, lvBusy = false;
  const lvMin = sec => { const m = Math.round((+sec || 0) / 60); return m >= 60 ? Math.floor(m / 60) + " h " + (m % 60 ? (m % 60) + " min" : "") : (m || 1) + " min"; };
  function cartiRows() {
    if (!LV) return `<p class="fam-fn" id="fam-cmsg">Se încarcă cărțile…</p>`;
    if (!LV.length) return `<p class="fam-fn" id="fam-cmsg">Cărțile nu se pot încărca acum. Încearcă din nou puțin mai târziu.</p>`;
    return `<p class="fam-fn">${LV.length} cărți audio de la LibriVox (engleză, domeniu public). Apeși pe carte ca s-o asculți în aplicație.</p><div class="fam-list" id="fam-books">${LV.map(b => `<div class="fam-rw" data-ft="${esc((b.t + " " + b.a).toLowerCase())}"><button type="button" class="fam-row fam-frow" data-fam-carte="${esc(b.id)}" data-fam-t="${esc(b.t)}" data-fam-i="${esc(b.ia || "")}"><span class="fam-poster cv"><img src="/lv-cover/${esc(b.id)}.jpg${b.ia ? "?i=" + encodeURIComponent(b.ia) : ""}" loading="lazy" decoding="async" alt=""></span><span class="fam-tx"><b>${esc(b.t)}</b><em>${esc(b.a)}${b.a ? " · " : ""}${b.n} capitole · ${lvMin(b.s)}</em></span></button><button type="button" class="fam-shbtn" data-fam-shc="${esc(b.id)}" data-fam-t="${esc(b.t)}" data-fam-i="${esc(b.ia || "")}" aria-label="Distribuie: ${esc(b.t)}" title="Distribuie">${SHICON}</button></div>`).join("")}</div>`;
  }
  function cartiHtml() {
    if (!LV && !lvBusy) loadCarti();
    return secHtml(CATSEC) + `<h3 class="fam-h">Cărți audio de la LibriVox</h3><div class="fam-fq"><input type="search" id="fam-cq" data-keep placeholder="Caută o carte…" autocomplete="off" aria-label="Caută o carte"></div><div id="fam-cb">${cartiRows()}</div>`;
  }
  async function loadCarti(tries) {
    lvBusy = true; tries = tries || 0;
    let j = null; try { j = await getJson("/lv-books", 40000); } catch (e) { }
    const got = (j && j.books) || [];
    if (got.length) LV = got.slice().sort((a, b) => a.t.localeCompare(b.t, "en", { numeric: true }));
    const more = j && j.pending > 0 && tries < 5;   // serverul n-a ajuns la toate cărțile din prima: încearcă încă o dată
    if (!LV && !more) LV = [];
    lvBusy = false;
    const box = document.getElementById("fam-cb"); if (box) box.innerHTML = cartiRows();
    if (more) { lvBusy = true; setTimeout(() => { lvBusy = false; loadCarti(tries + 1); }, 1500); }
  }
  const carteLink = (id, t, ia) => { const b = baseUrl(); return b && /^\d{1,8}$/.test(id) ? b + "s/carte/" + id + "?t=" + encodeURIComponent(String(t || "").replace(/\s+/g, " ").trim().slice(0, 110)) + (/^[\w.-]{3,120}$/.test(ia || "") ? "&i=" + encodeURIComponent(ia) : "") : ""; };
  async function shareCarte(id, t, ia) {
    const url = carteLink(id, t, ia), line = "Ascultă cartea audio „" + t + "” în NIKA";
    const Cap = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Share;
    try {
      if (Cap) return await Cap.share({ title: t, text: line + (url ? "\n\n" + url : ""), url: url || undefined, dialogTitle: "Distribuie cartea" });
      if (navigator.share) return await navigator.share(url ? { title: t, text: line, url } : { title: t, text: line });
    } catch (e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(line + (url ? "\n\n" + url : "")); toastMsg(url ? "Linkul a fost copiat. Lipește-l unde vrei." : "Textul a fost copiat."); } catch (e) { toastMsg("Nu s-a putut distribui pe acest dispozitiv."); }
  }
  async function viewCarte(v, b, g) {
    b.appendChild(msg("Se încarcă cartea…"));
    let j; try { j = await getJson("/lv-book?id=" + encodeURIComponent(v.lv), 30000); } catch (e) { if (g !== gen) return; b.innerHTML = ""; b.appendChild(msg("Cartea nu se poate reda acum: " + (e && e.message ? e.message : "eroare") + ".")); return; }
    if (g !== gen) return; b.innerHTML = "";
    v.ia = v.ia || ""; v.base = ""; v.artist = j.a || "LibriVox"; v.album = j.t || v.t; if (j.l) v.u = j.l;
    v.eps = (j.secs || []).map((x, k) => [x.t || ("Capitolul " + (k + 1)), x.p ? lvMin(x.p) : "", x.u, k]);
    if (!v.eps.length) { b.appendChild(msg("Cartea nu are fișiere audio acum.")); return; }
    return viewAudio(v, b, g);
  }
  function openCarte(id, t, ia) { if (!/^\d{1,8}$/.test(id || "")) return; stack.length = 0; push({ type: "lvbook", t: t || "Carte audio", lv: id, ia: ia || "", sid: "lv" + id }); }
  document.addEventListener("error", e => { const t = e.target; if (t && t.tagName === "IMG" && t.closest && t.closest(".fam-poster")) t.closest(".fam-poster").classList.add("none"); }, true);
  document.addEventListener("input", e => {
    const q = e.target && (e.target.id === "fam-fq" || e.target.id === "fam-cq") ? e.target : null; if (!q) return;
    const v = q.value.trim().toLowerCase(); document.querySelectorAll(q.id === "fam-cq" ? "#fam-books .fam-rw" : "#fam-films .fam-rw").forEach(r => { r.hidden = !!v && !(r.getAttribute("data-ft") || "").includes(v); });
  });
  // Linkurile se verifică din aplicație (serverul NIKA le încearcă); cele găsite moarte (404 etc.) dispar din listă.
  const SHAREABLE = { lvbook: 1, film: 1, chan: 1, audio: 1, shorts: 1, yt1: 1, ytsearch: 1, site: 1 };
  const SHICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.6l6.8-4.2M8.6 13.4l6.8 4.2"/></svg>';
  let OKM = {}; try { OKM = JSON.parse(sessionStorage.getItem("nika-fam-ok") || "{}") || {}; } catch (e) { }
  const saveOk = () => { try { sessionStorage.setItem("nika-fam-ok", JSON.stringify(OKM)); } catch (e) { } };
  async function checkItem(i) {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 12000);
    try {
      if (i.k === "chan") { const r = await fetch("/yt-shorts?k=lf&c=" + encodeURIComponent(i.ch.handle), { credentials: "omit", signal: ac.signal }); if (r.status === 400 || r.status === 404) return false; if (!r.ok) return null; const j = await r.json(); return (j.items || []).length ? true : false; }
      const r = await fetch("/link-ok?u=" + encodeURIComponent(i.k === "yt1" ? "https://www.youtube.com/watch?v=" + i.vid : i.u), { credentials: "omit", signal: ac.signal });
      if (!r.ok) return null; const j = await r.json(); return typeof j.ok === "boolean" ? j.ok : null;
    } catch (e) { return null; } finally { clearTimeout(t); }
  }
  let chkBusy = false;
  async function runChecks() {
    if (chkBusy) return; chkBusy = true;
    try {
      for (;;) {
        const rows = Array.from(document.querySelectorAll(".fam-row[data-fam-chk]")).slice(0, 4); if (!rows.length) break;
        await Promise.all(rows.map(async row => {
          const id = row.getAttribute("data-fam"), it = byId(id); row.removeAttribute("data-fam-chk"); if (!it) return;
          const ok = await checkItem(it); OKM[id] = ok === false ? 0 : 1; saveOk();
          if (ok === false) { const sec = row.closest(".fam-sec"), wrap = row.closest(".fam-rw"); (wrap || row).remove(); if (sec && !sec.querySelector(".fam-row")) sec.remove(); }
        }));
      }
    } finally { chkBusy = false; }
  }
  const needsChk = i => (i.chk || i.k === "chan") && OKM[i.id] === undefined;
  const rowHtml = i => `<div class="fam-rw"><button type="button" class="fam-row" data-fam="${esc(i.id)}"${needsChk(i) ? " data-fam-chk" : ""}><span class="fam-tx"><b>${esc(i.t)}</b><small>${esc(i.d)}</small><em>${esc(hostOf(i.u))} · ${esc(BADGE[i.k] || "")}</em></span><span class="fam-go" aria-hidden="true">›</span></button>${SHAREABLE[i.k] ? `<button type="button" class="fam-shbtn" data-fam-sh="${esc(i.id)}" aria-label="Distribuie: ${esc(i.t)}" title="Distribuie">${SHICON}</button>` : ""}</div>`;
  const secHtml = s => { const its = s.items.filter(i => OKM[i.id] !== 0); if (!its.length) return ""; return `<section class="fam-sec" aria-label="${esc(s.t)}"><h3 class="fam-h">${esc(s.t)}</h3><div class="fam-list">${its.map(rowHtml).join("")}</div></section>`; };
  function html() {
    setTimeout(runChecks, 80);
    return SECTIONS.map(secHtml).join("");
  }

  // ---------- distribuire: /s/fam/<id> arată previzualizare (Facebook, WhatsApp, Instagram), apoi deschide NIKA direct la conținut
  const baseUrl = () => { try { if (typeof siteLink === "function") { const b = siteLink(); if (b) return b; } } catch (e) { } return /^https?:$/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname) ? location.origin + "/" : ""; };
  const ID_RE = /^[\w-]{2,40}$/;
  function famLink(id, ex) {
    const b = baseUrl(); if (!b || !ID_RE.test(id)) return "";
    const q = []; ex = ex || {};
    if (ex.e) q.push("e=" + (ex.e | 0)); if (ex.v && /^[\w-]{11}$/.test(ex.v)) q.push("v=" + ex.v); if (ex.t) q.push("t=" + encodeURIComponent(String(ex.t).replace(/\s+/g, " ").trim().slice(0, 110)));
    return b + "s/fam/" + id + (q.length ? "?" + q.join("&") : "");
  }
  async function shareFam(id, ex) {
    const it = byId(id); if (!it) return; ex = ex || {};
    const title = ex.t || it.t, url = famLink(id, ex);
    const text = (ex.t ? ex.t + " · " : "") + it.t + " în NIKA" + (url ? "\n\n" + url : "");
    const Cap = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Share;
    try {
      if (Cap) return await Cap.share({ title, text, url: url || undefined, dialogTitle: "Distribuie" });
      if (navigator.share) return await navigator.share(url ? { title, text: title + " · în NIKA", url } : { title, text });
    } catch (e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(text); toastMsg(url ? "Linkul a fost copiat. Lipește-l unde vrei." : "Textul a fost copiat."); } catch (e) { toastMsg("Nu s-a putut distribui pe acest dispozitiv."); }
  }
  const filmLink = (id, t) => { const b = baseUrl(); return b && /^[0-9a-f-]{36}$/.test(id) ? b + "s/film/" + id + "?t=" + encodeURIComponent(String(t || "").replace(/\s+/g, " ").trim().slice(0, 110)) : ""; };
  async function shareFilm(id) {
    const f = filmById(id); if (!f) return;
    const url = filmLink(id, f[1]), line = "Vizionează filmul „" + f[1] + "” în NIKA";
    // Încălzește afișul înainte de distribuire: roboții WhatsApp/Facebook așteaptă puțin, iar prima luare a afișului durează.
    try { const b = baseUrl(); if (b) await Promise.race([fetch(b + "film-img/" + id + ".jpg?fb=1", { credentials: "omit", mode: "no-cors" }), new Promise(r => setTimeout(r, 4500))]); } catch (e) { }
    const Cap = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Share;
    try {
      if (Cap) return await Cap.share({ title: f[1], text: line + (url ? "\n\n" + url : ""), url: url || undefined, dialogTitle: "Distribuie filmul" });
      if (navigator.share) return await navigator.share(url ? { title: f[1], text: line, url } : { title: f[1], text: line });
    } catch (e) { if (e && e.name === "AbortError") return; }
    try { await navigator.clipboard.writeText(line + (url ? "\n\n" + url : "")); toastMsg(url ? "Linkul a fost copiat. Lipește-l unde vrei." : "Textul a fost copiat."); } catch (e) { toastMsg("Nu s-a putut distribui pe acest dispozitiv."); }
  }
  function toastMsg(t) { try { if (typeof toast === "function") return toast(t); } catch (e) { } const d = el("div", "fam-toast", t); document.body.appendChild(d); setTimeout(() => d.remove(), 3000); }
  function openExternal(u) {
    if (!/^https?:\/\//i.test(u || "")) return;
    const B = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Browser;
    if (B) B.open({ url: u }); else window.open(u, "_blank", "noopener");
  }

  function ensure() {
    if (ov) return ov;
    ov = document.createElement("div"); ov.id = "fam-overlay"; ov.hidden = true;
    ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
    ov.innerHTML = `<div class="fam-top"><button type="button" class="fam-back" data-fam-back>← Înapoi</button><span class="fam-title" id="fam-title"></span><button type="button" class="fam-extbtn" data-fam-share aria-label="Distribuie" title="Distribuie" hidden>${SHICON}</button><button type="button" class="fam-extbtn" data-fam-ext aria-label="Deschide în browser" title="Deschide în browser">↗</button></div><div class="fam-body" id="fam-body"></div>`;
    document.body.appendChild(ov);
    return ov;
  }
  const $ = s => ov && ov.querySelector(s);
  const body = () => $("#fam-body");
  const el = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
  const msg = (t, withExt) => { const d = el("div", "fam-msg"); d.appendChild(el("p", "", t)); if (withExt) { const b = el("button", "fam-btn", "Deschide în browser"); b.type = "button"; b.setAttribute("data-fam-ext", ""); d.appendChild(b); } return d; };
  const frameBar = () => { const d = el("div", "fam-bar", "Dacă rămâne goală, sursa nu permite afișarea aici. "); const b = el("button", "fam-link", "Deschide în browser"); b.type = "button"; b.setAttribute("data-fam-ext", ""); d.appendChild(b); return d; };
  const ytPlayer = (id, auto) => { const w = el("div", "fam-vid"), f = document.createElement("iframe"); f.title = "Videoclip"; f.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(id) + "?playsinline=1&rel=0" + (auto ? "&autoplay=1" : ""); f.setAttribute("allow", "autoplay; encrypted-media; picture-in-picture; fullscreen"); f.allowFullscreen = true; f.referrerPolicy = "strict-origin-when-cross-origin"; w.appendChild(f); return w; };
  const embedFrame = (src, title) => { const f = document.createElement("iframe"); f.className = "fam-frame"; f.title = title; f.src = src; f.referrerPolicy = "no-referrer"; f.setAttribute("sandbox", "allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-presentation"); f.setAttribute("allow", "fullscreen; autoplay"); return f; };
  async function getJson(path, ms) {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), ms || 20000);
    try { const r = await fetch(path, { credentials: "omit", signal: ac.signal }); let j = null; try { j = await r.json(); } catch (e) { } if (!r.ok) throw new Error((j && j.error) || ("Eroare " + r.status)); if (!j || typeof j !== "object") throw new Error("serverul NIKA nu a răspuns; verifică dacă _worker.js și _routes.json sunt încărcate"); return j; } finally { clearTimeout(t); }
  }

  // ---------- navigare (stivă)
  let curAudio = null;
  const stopAudio = () => { if (curAudio) { try { curAudio.pause(); curAudio.removeAttribute("src"); curAudio.load(); } catch (e) { } curAudio = null; } try { if (navigator.mediaSession) navigator.mediaSession.metadata = null; } catch (e) { } };
  function render() {
    stopAudio();
    const v = stack[stack.length - 1]; if (!v) return;
    ensure(); gen++; const g = gen, b = body();
    $("#fam-title").textContent = v.t || ""; ov.setAttribute("aria-label", v.t || "Resurse");
    $("[data-fam-ext]").hidden = !v.u; $("[data-fam-share]").hidden = !(v.sid && SHAREABLE[v.type]);
    b.innerHTML = ""; b.scrollTop = 0;

    (VIEWS[v.type] || VIEWS.site)(v, b, g);
  }
  function push(v) {
    ensure(); const cur = stack[stack.length - 1];
    if (cur) { const c = body().querySelector(".fam-scroll"); if (c) cur.sy = c.scrollTop; }
    stack.push(v); open = true; ov.hidden = false; document.documentElement.classList.add("fam-lock"); render();
    const bb = $("[data-fam-back]"); if (bb) bb.focus();
  }
  function close() {
    if (!open) return; stopAudio(); open = false; gen++; stack.length = 0;
    if (ov) { ov.hidden = true; body().innerHTML = ""; }
    document.documentElement.classList.remove("fam-lock");
  }
  function back() { if (stack.length > 1) { stack.pop(); render(); } else close(); }

  // ---------- pagină de site, afișată cu interfața NIKA
  function runs(rs, parent) {
    rs.forEach(r => {
      let n = document.createTextNode(r.x);
      if (r.i) { const e = el("em"); e.appendChild(n); n = e; }
      if (r.b) { const e = el("strong"); e.appendChild(n); n = e; }
      if (r.h) {
        const a = el("a", r.k ? "fam-a fam-in" : "fam-a"); a.href = r.h; a.setAttribute(r.k ? "data-fam-go" : "data-fam-open", r.h); a.appendChild(n); n = a;
      }
      parent.appendChild(n);
    });
  }
  function blockNode(b) {
    if (b.t === "h") { const h = el("h" + Math.min(Math.max((b.l || 2) + 1, 3), 6), "fam-bh"); runs(b.r, h); return h; }
    if (b.t === "li") { const p = el("p", "fam-bli"); runs(b.r, p); return p; }
    if (b.t === "q") { const q = el("blockquote", "fam-bq"); runs(b.r, q); return q; }
    if (b.t === "pre") return el("pre", "fam-bpre", b.x);
    if (b.t === "img") { const i = document.createElement("img"); i.className = "fam-bimg"; i.src = b.src; i.alt = b.alt || ""; i.loading = "lazy"; i.referrerPolicy = "no-referrer"; i.addEventListener("error", () => i.remove()); return i; }
    if (b.t === "audio") { const w = el("div", "fam-baud"); if (b.title) w.appendChild(el("b", "", b.title)); const a = document.createElement("audio"); a.controls = true; a.preload = "none"; a.src = b.src; w.appendChild(a); return w; }
    const p = el("p", "fam-bp"); runs(b.r, p); return p;
  }
  function pageNode(v, d) {
    const sc = el("div", "fam-scroll"), art = el("article", "fam-art");
    const hasH1 = d.blocks.length && d.blocks[0].t === "h";
    if (!hasH1 && (d.title || v.t)) art.appendChild(el("h2", "fam-bh1", d.title || v.t));
    const first = 150, step = 250; let at = 0;
    const more = el("button", "fam-more"); more.type = "button";
    const chunk = n => { const fr = document.createDocumentFragment(); const end = Math.min(at + n, d.blocks.length); for (; at < end; at++) fr.appendChild(blockNode(d.blocks[at])); art.insertBefore(fr, more); if (at >= d.blocks.length) more.remove(); else more.textContent = "Arată mai mult (" + (d.blocks.length - at) + " blocuri)"; };
    art.appendChild(more); chunk(first);
    more.addEventListener("click", () => chunk(step));
    sc.appendChild(art);
    if (d.links && d.links.length && (d.kind === "list" || d.blocks.length < 12)) {
      const sec = el("section", "fam-links"); sec.appendChild(el("h3", "fam-h", "Pagini de pe site"));
      const lst = el("div", "fam-list");
      d.links.slice(0, 120).forEach(l => { const b = el("button", "fam-row"); b.type = "button"; b.setAttribute("data-fam-go", l.h); b.setAttribute("data-fam-t", l.x); const t = el("span", "fam-tx"); t.appendChild(el("b", "", l.x)); t.appendChild(el("em", "", hostOf(l.h))); b.appendChild(t); b.appendChild(el("span", "fam-go", "›")); lst.appendChild(b); });
      sec.appendChild(lst); sc.appendChild(sec);
    }
    const foot = el("div", "fam-foot");
    if (d.truncated) foot.appendChild(el("p", "", "Pagina este foarte lungă: aici este afișat începutul."));
    const src = el("p", "", "Sursă: " + (d.site ? d.site + " · " : "") + hostOf(d.url || v.u) + " · conținutul aparține site-ului. ");
    const o = el("button", "fam-link", "Deschide originalul ↗"); o.type = "button"; o.setAttribute("data-fam-ext", ""); src.appendChild(o); foot.appendChild(src);
    sc.appendChild(foot);
    return sc;
  }
  async function viewSite(v, b, g) {
    b.appendChild(msg("Se încarcă pagina…"));
    let d = rcache.get(v.u);
    if (!d) {
      try { d = await getJson("/reader?u=" + encodeURIComponent(v.u), 25000); } catch (e) { if (g !== gen) return; b.innerHTML = ""; b.appendChild(msg("Nu am putut afișa pagina aici (" + (e && e.message ? e.message : "eroare") + "). O poți deschide în browser.", true)); return; }
      if (rcache.size > 30) rcache.delete(rcache.keys().next().value);
      rcache.set(v.u, d);
    }
    if (g !== gen) return;
    b.innerHTML = "";
    let n; try { if (!d || !Array.isArray(d.blocks)) throw new Error("răspuns invalid"); n = pageNode(v, d); } catch (e) { rcache.delete(v.u); b.appendChild(msg("Nu am putut afișa pagina aici (" + (e && e.message ? e.message : "eroare") + "). O poți deschide în browser.", true)); return; }
    b.appendChild(n); if (v.sy) n.scrollTop = v.sy;
  }

  // ---------- canal YouTube
  async function viewChannel(v, b, g) {
    if (!ytOk(v.h)) { b.appendChild(msg("Canal invalid.", true)); return; }
    b.appendChild(msg("Se încarcă videoclipurile…"));
    let items = [];
    try { const j = await getJson("/yt-shorts?k=lf&c=" + encodeURIComponent(v.h), 15000); items = (j.items || []).filter(x => /^[\w-]{11}$/.test(x.id || "")).slice(0, 20); } catch (e) { }
    if (g !== gen) return;
    b.innerHTML = "";
    if (!items.length) { b.appendChild(msg("Nu am putut încărca videoclipurile acum. Încearcă mai târziu sau deschide canalul în YouTube.", true)); return; }
    videoList(b, items.map(x => ({ id: x.id, title: x.title, sub: (x.published || "").slice(0, 10) })));
  }
  function videoList(b, items) {
    const wrap = el("div", "fam-chan"), pl = el("div"); pl.id = "fam-player"; pl.appendChild(ytPlayer(items[0].id, false));
    const list = el("div", "fam-vlist");
    items.forEach((x, i) => {
      const bt = el("button", "fam-vi" + (i === 0 ? " on" : "")); bt.type = "button"; bt.setAttribute("data-fam-play", x.id);
      const im = document.createElement("img"); im.src = "https://i.ytimg.com/vi/" + encodeURIComponent(x.id) + "/mqdefault.jpg"; im.alt = ""; im.loading = "lazy"; bt.appendChild(im);
      const sp = el("span"); sp.appendChild(el("b", "", x.title || "Videoclip")); if (x.sub) sp.appendChild(el("small", "", x.sub)); bt.appendChild(sp); list.appendChild(bt);
    });
    wrap.appendChild(pl); wrap.appendChild(list); b.appendChild(wrap);
  }

  // ---------- căutări
  async function viewSearch(v, b, g) {
    const s = v.type === "ytsearch" ? "yt" : v.type === "archive" ? "ar" : "gb";
    b.appendChild(msg("Se caută…"));
    let items = [];
    try { const j = await getJson("/fam-search?s=" + s + "&q=" + encodeURIComponent(v.q), 20000); items = j.items || []; } catch (e) { if (g !== gen) return; b.innerHTML = ""; b.appendChild(msg("Căutarea nu a reușit acum (" + (e && e.message ? e.message : "eroare") + "). Încearcă din nou mai târziu sau deschide-o în browser.", true)); return; }
    if (g !== gen) return; b.innerHTML = "";
    if (!items.length) { b.appendChild(msg("Niciun rezultat.", true)); return; }
    if (s === "yt") { videoList(b, items.map(x => ({ id: x.id, title: x.title, sub: [x.by, x.len, x.when].filter(Boolean).join(" · ") }))); return; }
    const sc = el("div", "fam-scroll"), lst = el("div", "fam-list fam-pad");
    items.forEach((x, i) => {
      const bt = el("button", "fam-row"); bt.type = "button"; bt.setAttribute("data-fam-res", s + ":" + i);
      if (x.thumb) { const im = document.createElement("img"); im.className = "fam-cover"; im.src = x.thumb; im.alt = ""; im.loading = "lazy"; im.referrerPolicy = "no-referrer"; bt.appendChild(im); }
      const t = el("span", "fam-tx"); t.appendChild(el("b", "", x.title || x.id)); const sub = [x.by, x.year].filter(Boolean).join(" · "); if (sub) t.appendChild(el("small", "", sub));
      if (x.desc) t.appendChild(el("small", "fam-dsc", x.desc)); bt.appendChild(t); bt.appendChild(el("span", "fam-go", "›")); lst.appendChild(bt);
    });
    sc.appendChild(lst); b.appendChild(sc); v.items = items;
  }
  // ---------- emisiuni audio (MP3): play, merg una după alta, Următorul / Anterior
  async function viewAudio(v, b, g) {
    let eps = (v.eps || []).map((x, k) => x.length > 3 ? x : [x[0], x[1], x[2], k]); let cur = -1, errs = 0;
    if (v.chkEach) {   // verifică fiecare fișier; rămân doar cele care există
      b.appendChild(msg("Se verifică emisiunile…"));
      const res = await Promise.all(eps.map(async x => { try { const r = await fetch("/link-ok?u=" + encodeURIComponent(v.base + x[2]), { credentials: "omit" }); const j = await r.json(); return j && j.ok === false ? false : true; } catch (e) { return true; } }));
      if (g !== gen) return; b.innerHTML = ""; eps = eps.filter((x, k) => res[k]);
      if (!eps.length) { b.appendChild(msg("Fișierele audio nu sunt disponibile acum.", true)); return; }
    }
    const wrap = el("div", "fam-chan"), box = el("div", "fam-aud"), tt = el("b", "fam-aud-t", ""), sb = el("small", "", "");
    const au = document.createElement("audio"); au.controls = true; au.preload = "none"; au.setAttribute("playsinline", ""); au.className = "fam-aud-a"; curAudio = au;
    const ctl = el("div", "fam-aud-c"), pv = el("button", "fam-btn", "⏮ Anterior"), nx = el("button", "fam-btn", "Următorul ⏭"); pv.type = nx.type = "button";
    const list = el("div", "fam-vlist"), rows = [];
    function play(i) {
      if (!eps.length) return; if (i >= eps.length) i = 0; if (i < 0) i = eps.length - 1; cur = i;
      au.src = v.base + eps[i][2]; v.cur = eps[i][3]; v.curT = eps[i][0]; const pr = au.play(); if (pr && pr.catch) pr.catch(() => { });
      tt.textContent = eps[i][0]; sb.textContent = "Nr. " + (i + 1) + " din " + eps.length + " · " + eps[i][1];
      rows.forEach((r, k) => r.classList.toggle("on", k === i)); const on = rows[i]; if (on && on.scrollIntoView) { try { on.scrollIntoView({ block: "nearest" }); } catch (e) { } }
      try { if (navigator.mediaSession && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: eps[i][0], artist: v.artist || "Simona Ciobanu", album: v.album || "Patristic Psychology" }); } catch (e) { }
    }
    au.addEventListener("ended", () => play(cur + 1));
    au.addEventListener("playing", () => { errs = 0; });
    au.addEventListener("error", () => { if (++errs > 5) { tt.textContent = "Nu pot reda acum emisiunile. Încearcă mai târziu."; return; } setTimeout(() => { if (curAudio === au) play(cur + 1); }, 500); });
    pv.addEventListener("click", () => play(cur - 1)); nx.addEventListener("click", () => play(cur + 1));
    try { if (navigator.mediaSession) { navigator.mediaSession.setActionHandler("nexttrack", () => play(cur + 1)); navigator.mediaSession.setActionHandler("previoustrack", () => play(cur - 1)); } } catch (e) { }
    eps.forEach((x, i) => { const bt = el("button", "fam-vi"); bt.type = "button"; const sp = el("span"); sp.appendChild(el("b", "", (i + 1) + ". " + x[0])); sp.appendChild(el("small", "", x[1])); bt.appendChild(sp); bt.addEventListener("click", () => play(i)); rows.push(bt); list.appendChild(bt); });
    ctl.appendChild(pv); ctl.appendChild(nx); box.appendChild(tt); box.appendChild(sb); box.appendChild(au); box.appendChild(ctl);
    wrap.appendChild(box); wrap.appendChild(list); b.appendChild(wrap); { const sp = eps.findIndex(x => x[3] === v.startAt); play(sp > 0 ? sp : 0); }
  }
  async function viewFilm(v, b, g) {
    const note = el("div", "fam-msg"); note.appendChild(el("p", "", "Se pregătește filmul…")); b.appendChild(note);
    let ok = null;
    try { const r = await Promise.race([fetch("/frame-ok?u=" + encodeURIComponent(v.u)), new Promise((_, rej) => setTimeout(() => rej(new Error("t")), 6000))]); const d = await r.json(); if (d && typeof d.ok === "boolean") ok = d.ok; } catch (e) { }
    if (g !== gen) return; b.innerHTML = "";
    if (ok === false) { b.appendChild(msg("Siteul EWTN nu permite redarea în interiorul altor aplicații. Filmul „" + v.t + "” se deschide în browser.", true)); return; }
    b.appendChild(frameBar()); b.appendChild(embedFrame(v.u, v.t));
  }
  function viewVideo(v, b) { const w = el("div", "fam-chan"); w.appendChild(ytPlayer(v.vid, true)); const d = el("div", "fam-aud"); d.appendChild(el("b", "fam-aud-t", v.t)); w.appendChild(d); b.appendChild(w); }
  function viewEmbed(v, b) { b.appendChild(embedFrame(v.src, v.t)); b.appendChild(frameBar()); }
  function viewBook(v, b) {
    const x = v.item, sc = el("div", "fam-scroll"), art = el("article", "fam-art");
    if (x.thumb) { const im = document.createElement("img"); im.className = "fam-bimg fam-bk"; im.src = x.thumb; im.alt = ""; im.referrerPolicy = "no-referrer"; im.addEventListener("error", () => im.remove()); art.appendChild(im); }
    art.appendChild(el("h2", "fam-bh1", x.title)); if (x.by) art.appendChild(el("p", "fam-bp", x.by + (x.year ? " · " + x.year : "")));
    if (x.desc) art.appendChild(el("p", "fam-bp", x.desc + (x.desc.length >= 300 ? "…" : "")));
    if (x.embed && x.view !== "NO_PAGES") { const rd = el("button", "fam-btn", x.view === "ALL_PAGES" ? "Citește în aplicație" : "Citește fragmentul în aplicație"); rd.type = "button"; rd.setAttribute("data-fam-read", x.id); art.appendChild(rd); }
    else art.appendChild(el("p", "fam-bp fam-note2", "Google nu permite citirea acestei cărți în aplicație. O poți deschide în browser."));
    sc.appendChild(art); b.appendChild(sc);
  }
  const VIEWS = { lvbook: viewCarte, film: viewFilm, yt1: viewVideo, audio: viewAudio, site: viewSite, yt: viewChannel, ytsearch: viewSearch, archive: viewSearch, gbooks: viewSearch, embed: viewEmbed, book: viewBook };

  function openFilm(id) { const f = filmById(id); if (!f) return; stack.length = 0; push({ type: "film", t: f[1], u: FILM_BASE + f[0], sid: f[0] }); }
  function openItem(id, ex) {
    ex = ex || {};
    const i = byId(id); if (!i) return;
    if (i.k === "ext") { openExternal(i.u); return; }
    if (i.k === "shorts") {
      const L = ((window.IMPREUNA_CONFIG || {}).familyShortsChannels || []);
      if (window.NikaShorts && window.NikaShorts.open && L.length) { close(); window.NikaShorts.open({ channels: L }); } else openExternal(i.u);
      return;
    }
    if (i.k === "chan") {
      if (window.NikaCateheze && window.NikaCateheze.open) { close(); window.NikaCateheze.open({ channels: [i.ch], title: i.t, per: 15, shareId: i.id, start: ex.v ? { id: ex.v, title: ex.t || "" } : null }); } else openExternal(i.u);
      return;
    }
    stack.length = 0; rcache.size > 60 && rcache.clear();
    push({ type: i.k, t: i.t, u: i.u, h: i.h, q: i.q, eps: i.eps, base: i.base, chkEach: i.chkEach, vid: i.vid, sid: i.id, startAt: ex.e ? (ex.e | 0) - 1 : 0 });
  }
  const READABLE = u => { try { const h = new URL(u).hostname.toLowerCase(); return ALL.some(i => { if (i.k !== "site") return false; const d = hostOf(i.u); return h === d || h.endsWith("." + d); }); } catch (e) { return false; } };

  document.addEventListener("click", e => {
    const t = e.target && e.target.closest ? e.target.closest("[data-fam-shc],[data-fam-carte],[data-fam-shf],[data-fam-film],[data-fam-sh],[data-fam-share],[data-fam],[data-fam-back],[data-fam-ext],[data-fam-play],[data-fam-go],[data-fam-open],[data-fam-res],[data-fam-read]") : null;
    if (!t) return;
    e.preventDefault();
    const cur = stack[stack.length - 1];
    if (t.hasAttribute("data-fam-shc")) shareCarte(t.getAttribute("data-fam-shc"), t.getAttribute("data-fam-t") || "", t.getAttribute("data-fam-i") || "");
    else if (t.hasAttribute("data-fam-carte")) openCarte(t.getAttribute("data-fam-carte"), t.getAttribute("data-fam-t") || "", t.getAttribute("data-fam-i") || "");
    else if (t.hasAttribute("data-fam-shf")) shareFilm(t.getAttribute("data-fam-shf"));
    else if (t.hasAttribute("data-fam-film")) openFilm(t.getAttribute("data-fam-film"));
    else if (t.hasAttribute("data-fam-sh")) shareFam(t.getAttribute("data-fam-sh"));
    else if (t.hasAttribute("data-fam-share")) { if (cur && cur.type === "lvbook") shareCarte(cur.lv, cur.t, cur.ia); else if (cur && cur.type === "film") shareFilm(cur.sid); else if (cur && cur.sid) shareFam(cur.sid, cur.type === "audio" && cur.cur != null ? { e: cur.cur + 1, t: cur.curT } : null); }
    else if (t.hasAttribute("data-fam")) openItem(t.getAttribute("data-fam"));
    else if (t.hasAttribute("data-fam-back")) back();
    else if (t.hasAttribute("data-fam-ext")) { if (cur) openExternal(cur.u); }
    else if (t.hasAttribute("data-fam-open")) openExternal(t.getAttribute("data-fam-open"));
    else if (t.hasAttribute("data-fam-go")) { const u = t.getAttribute("data-fam-go"); if (READABLE(u)) { const nv = { type: "site", t: t.getAttribute("data-fam-t") || (t.textContent || "").trim().slice(0, 80) || hostOf(u), u }; if (cur && cur.type === "site") { stack[stack.length - 1] = nv; render(); } else push(nv); } else openExternal(u); }
    else if (t.hasAttribute("data-fam-play")) { const pl = $("#fam-player"); if (pl) { pl.innerHTML = ""; pl.appendChild(ytPlayer(t.getAttribute("data-fam-play"), true)); } ov.querySelectorAll(".fam-vi").forEach(x => x.classList.toggle("on", x === t)); }
    else if (t.hasAttribute("data-fam-res") && cur && cur.items) {
      const [s, n] = t.getAttribute("data-fam-res").split(":"), x = cur.items[+n]; if (!x) return;
      if (s === "ar") push({ type: "embed", t: x.title, src: "https://archive.org/embed/" + encodeURIComponent(x.id), u: "https://archive.org/details/" + encodeURIComponent(x.id) });
      else push({ type: "book", t: x.title, item: x, u: "https://books.google.com/books?id=" + encodeURIComponent(x.id) });
    }
    else if (t.hasAttribute("data-fam-read") && cur && cur.item) push({ type: "embed", t: cur.item.title, src: "https://books.google.com/books?id=" + encodeURIComponent(cur.item.id) + "&pg=PP1&output=embed", u: cur.u });
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && open) back(); });

  // ---------- link primit: ?fam=<id>&e=<nr emisiune>&v=<id YouTube>&t=<titlu> deschide direct conținutul
  function deepOpen() {
    let sp; try { sp = new URLSearchParams(location.search); } catch (e) { return; }
    const cid = sp.get("carte");
    if (cid && /^\d{1,8}$/.test(cid)) { const ct = (sp.get("t") || "").slice(0, 110); try { const u = new URL(location.href); ["carte", "t"].forEach(k => u.searchParams.delete(k)); history.replaceState(null, "", u.pathname + u.search + u.hash); } catch (e) { } let n = 0; const go3 = () => { if (document.getElementById("app") || document.querySelector("main, #root, .tabbar") || n > 20) openCarte(cid, ct); else { n++; setTimeout(go3, 300); } }; setTimeout(go3, 600); return; }
    const fid = sp.get("film");
    if (fid && /^[0-9a-f-]{36}$/.test(fid)) { try { const u = new URL(location.href); ["film", "t"].forEach(k => u.searchParams.delete(k)); history.replaceState(null, "", u.pathname + u.search + u.hash); } catch (e) { } if (filmById(fid)) { let n = 0; const go2 = () => { if (document.getElementById("app") || document.querySelector("main, #root, .tabbar") || n > 20) openFilm(fid); else { n++; setTimeout(go2, 300); } }; setTimeout(go2, 600); } return; }
    const id = sp.get("fam"); if (!id) return;
    const ex = { e: /^\d{1,3}$/.test(sp.get("e") || "") ? +sp.get("e") : 0, v: /^[\w-]{11}$/.test(sp.get("v") || "") ? sp.get("v") : "", t: (sp.get("t") || "").slice(0, 110) };
    try { const u = new URL(location.href); ["fam", "e", "v", "t"].forEach(k => u.searchParams.delete(k)); history.replaceState(null, "", u.pathname + u.search + u.hash); } catch (e) { }
    if (!ID_RE.test(id) || !byId(id)) return;
    let tries = 0; const go = () => { if (document.getElementById("app") || document.querySelector("main, #root, .tabbar") || tries > 20) openItem(id, ex); else { tries++; setTimeout(go, 300); } };
    setTimeout(go, 600);
  }
  deepOpen();
  window.NikaFamilie = { cartiHtml, filmeHtml, filmCount: FILMS.length, shareLink: (id, ex) => shareFam(id, ex), html, close, back, isOpen: () => open, open: openItem, count: ALL.length, sections: SECTIONS };
})();
