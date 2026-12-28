export interface Source {
  label: string
  url: string
}

export interface BeatContent {
  title: string
  /** the lesson, in plain words */
  beginner: string
  /** shown under "More detail" */
  engineer: string
  sources: Source[]
}

export interface StageContent {
  id: string
  glossary: string[]
  beats: [BeatContent, BeatContent, BeatContent]
}

const V3: Source = { label: 'DeepSeek-V3 report', url: 'https://arxiv.org/abs/2412.19437' }
const V2: Source = { label: 'DeepSeek-V2 report', url: 'https://arxiv.org/abs/2405.04434' }
const R1: Source = { label: 'DeepSeek-R1 report', url: 'https://arxiv.org/abs/2501.12948' }
const CFG: Source = { label: 'DeepSeek-V3 settings file', url: 'https://huggingface.co/deepseek-ai/DeepSeek-V3/blob/main/config.json' }

const step = (title: string, beginner: string, engineer: string, ...sources: Source[]): BeatContent => ({ title, beginner, engineer, sources })

export const CONTENT: StageContent[] = [
  // ------------------------------------------------------------------ 1
  {
    id: 'data-collection',
    glossary: ['corpus', 'token', 'synthetic data', 'Common Crawl', 'data licensing'],
    beats: [
      step(
        'It starts with reading',
        'A language model learns by reading. So the first job is to collect a very large amount of text: web pages, books, research papers, code and more. DeepSeek-V3 was trained on 14.8 trillion tokens. A token is a short piece of text, often one word.',
        'The V3 report gives the volume, 14.8 trillion tokens, and says the share of maths and programming text was raised compared with V2, with wider language coverage. It does not publish a list of sources or their proportions, so the sources in this scene show common practice, not DeepSeek’s own mix.',
        V3,
      ),
      step(
        'Different sources teach different things',
        'Web pages cover almost every topic. Books show how to write clearly over many pages. Code teaches strict logic. Text in many languages helps the model speak to more people. When good examples are rare, another model can write some. That is called synthetic data.',
        'Code and maths are widely believed to help reasoning. Synthetic data is often used for worked solutions: DeepSeek generated 800,000 samples with R1 to train its smaller models.',
        V3,
        R1,
      ),
      step(
        'Not everything can be used',
        'Some text is protected by a licence, some contains private details, and some website owners do not want their pages used. A check at the entrance removes these documents before anything is stored.',
        'In practice this means respecting opt-out signals, keeping lists of allowed licences and detecting personal data. The rules differ between companies and countries. What passes is kept in distributed storage and later streamed to the training machines.',
        V3,
      ),
    ],
  },
  // ------------------------------------------------------------------ 2
  {
    id: 'data-processing',
    glossary: ['deduplication', 'quality filtering', 'normalization', 'dataset balancing', 'held-out set'],
    beats: [
      step(
        'Raw text is messy',
        'Text from the web is full of menus, adverts, copies of the same article and spam. If the model learned from that, it would write like that. So every document passes through a row of filters first.',
        'A typical pipeline extracts the text from HTML, detects the language, removes duplicates, scores quality and masks personal data. DeepSeek does not describe its filters in detail, so the filters and amounts in this scene are examples.',
        V3,
      ),
      step(
        'Five simple filters',
        'The first filter removes menus and broken characters. The second removes copies. The third drops pages with little value. The fourth hides names, emails and phone numbers. The last one makes sure no single topic or language takes over.',
        'Removing copies saves computing time and stops the model from memorizing text it sees too often. Filters that are too strict also remove dialects and rare topics, so the limits are tested on small models first.',
        V3,
      ),
      step(
        'Keep a part for the test',
        'A small part of the text is put aside and never used for training. Later it works like an exam with new questions. It shows whether the model really learned something or only remembers what it has seen.',
        'The error on this held-out text guides decisions during training. It also has to be compared with the training text, because an overlap would make the result look better than it is. The 14.8 trillion figure counts tokens after cleaning, so the raw text was larger.',
        V3,
      ),
    ],
  },
  // ------------------------------------------------------------------ 3
  {
    id: 'tokenization',
    glossary: ['token', 'token id', 'vocabulary', 'embedding', 'context window'],
    beats: [
      step(
        'Text becomes numbers',
        'A computer model works with numbers, not letters. A tokenizer cuts the text into small pieces called tokens and gives each piece a number from a fixed list. Common words are one token. Rare words are cut into several.',
        'DeepSeek uses byte-level BPE. The report describes a vocabulary of 128,000 tokens, and the settings file lists 129,280 including special ones. Any text can be split, because unknown characters fall back to single bytes.',
        V3,
        CFG,
      ),
      step(
        'A number becomes a meaning',
        'The number of a token says nothing about its meaning. So the model swaps it for a long list of numbers called an embedding. Tokens that are used in similar ways get similar lists. The model learns these lists by itself during training.',
        'In V3 each token becomes a list of 7,168 numbers. The position of the token in the text is added later, inside attention, with a method called RoPE. The same list then passes through all 61 layers and is refined at each one.',
        V3,
        CFG,
      ),
      step(
        'How much it can see at once',
        'The model can only look at a limited amount of text at a time. This is its context window. Your question and the answer so far share the same space. For V3 it is 128,000 tokens, roughly the length of a long book.',
        'Longer text needs more computing and more memory. V3 was first trained on pieces of 4,000 tokens. Two extra training steps then extended this to 32,000 and finally to 128,000.',
        V3,
      ),
    ],
  },
  // ------------------------------------------------------------------ 4
  {
    id: 'architecture',
    glossary: ['transformer', 'attention', 'mixture of experts', 'router', 'feed-forward network', 'logits'],
    beats: [
      step(
        'A tall stack of layers',
        'The model is a stack of layers that all work in a similar way. Text goes in at the bottom. Each layer adds a little more understanding. At the top, the model gives its guess for the next word. DeepSeek-V3 has 61 layers.',
        'Each layer has two parts: attention, then a feed-forward network. Both add their result to what came before. The first 3 layers use an ordinary network and the other 58 use experts. In total the model has 671 billion parameters, and about 37 billion are used for each token.',
        V3,
        CFG,
      ),
      step(
        'Attention: looking back',
        'To understand a word, the model looks back at the words before it and decides which ones matter. In “The robot lifted the box because it was light”, the word “it” should look at “box”. This looking back is called attention.',
        'V3 uses 128 attention heads in each layer, so it can follow many relations at once. To save memory it stores a small compressed summary of each token. This is called Multi-head Latent Attention. The V2 report says it needs 93.3% less memory than the earlier DeepSeek 67B.',
        V2,
        V3,
        CFG,
      ),
      step(
        'Calling a few experts',
        'Using the whole model for every word would be slow. So each layer is divided into 256 small experts, and a router picks 8 of them for each word. One shared expert always helps. The model knows a lot, but does only a small part of the work each time.',
        'This design is called mixture of experts. The router has to spread the work evenly. V3 does this by nudging each expert’s score up or down according to how busy it has been. The experts do not match neat topics such as history or maths.',
        V3,
        CFG,
      ),
    ],
  },
  // ------------------------------------------------------------------ 5
  {
    id: 'gpu-cluster',
    glossary: ['GPU', 'HBM', 'NVLink', 'InfiniBand', 'data parallelism', 'expert parallelism'],
    beats: [
      step(
        'Thousands of chips, one model',
        'Training needs far more computing than one machine can give. DeepSeek-V3 was trained on 2,048 GPUs working together. A GPU is a chip that can do thousands of small calculations at the same time.',
        'The chips were NVIDIA H800, a version of the H100 with slower links between chips. The report counts 2.788 million GPU hours in total, about 5.6 million dollars at 2 dollars per hour. That does not include earlier research and test runs.',
        V3,
      ),
      step(
        'Inside one server',
        'One server holds 8 GPUs. The model is too big for a single GPU, so it is split between many. They have to exchange results all the time, which is why the connections between them matter as much as the chips.',
        'Each H800 has 80 GB of fast memory. Links inside a server (NVLink) are several times faster than the network between servers (InfiniBand), so the busiest communication stays inside a server. DeepSeek overlaps communication with computing so that chips wait less.',
        V3,
      ),
      step(
        'Sharing the work',
        'There are four common ways to split the job. Give every GPU different data, a slice of each layer, a few whole layers, or a few of the experts. Large models mix these methods. Open “Try it” to compare them.',
        'V3 combines pipeline parallelism, in a form called DualPipe, with expert parallelism. Each token is sent to at most 4 servers. The report says this avoided the more expensive tensor parallelism during training.',
        V3,
      ),
    ],
  },
  // ------------------------------------------------------------------ 6
  {
    id: 'pretraining',
    glossary: ['loss', 'backpropagation', 'gradient descent', 'learning rate', 'checkpoint', 'optimizer'],
    beats: [
      step(
        'Guess the next word',
        'Training is one simple game. Show the model some text, hide the next word and let it guess. Then measure how wrong it was and adjust it slightly, so the next guess is a little better. This is repeated trillions of times.',
        'The measure of how wrong it was is called the loss. An algorithm called backpropagation works out how each parameter contributed to the error, and an optimizer (AdamW in V3) makes the change. Most of V3’s calculations used 8-bit numbers to save time and memory.',
        V3,
      ),
      step(
        'Watching it learn',
        'The upper line shows the error going down, quickly at first and then slowly. The lower line shows how large each correction is. It stays large for most of the training and gets small at the end, for the fine adjustments.',
        'The lower line follows the V3 report. The learning rate is 0.00022 until 10 trillion tokens, falls smoothly to 0.000022 over the next 4.3 trillion, and ends at 0.0000073 for the last 167 billion. The error line is an example, not DeepSeek’s data.',
        V3,
      ),
      step(
        'Try one correction yourself',
        'Open “Try it” to train a tiny model with only five possible words. Pick the right word, press the button and watch its chance go up. The real model does the same thing, with 671 billion numbers instead of five.',
        'The exercise runs real gradient descent. The chance of each word comes from softmax, the error is the negative logarithm of the chance given to the right word, and each step moves the scores against the gradient. Very large corrections can overshoot.',
        V3,
      ),
    ],
  },
  // ------------------------------------------------------------------ 7
  {
    id: 'post-training',
    glossary: ['supervised fine-tuning', 'instruction dataset', 'rejection sampling', 'preference optimization', 'alignment'],
    beats: [
      step(
        'It can write, but it does not answer yet',
        'After pretraining, the model only knows how to continue text. Ask it a question and it may simply write more questions. It now studies thousands of good conversations and learns that a question should be followed by an answer.',
        'This is called supervised fine-tuning. In V3 all of the training after pretraining took about 5,000 GPU hours, compared with 2.664 million for pretraining itself. The two answers on the screen are made-up examples.',
        V3,
        R1,
      ),
      step(
        'Keep only the good answers',
        'Good examples are hard to write by hand. A useful trick is to let a model write many answers to the same question, check them, and keep only the correct ones. The rest are thrown away.',
        'This is called rejection sampling. For R1, DeepSeek collected about 600,000 reasoning samples this way and added about 200,000 other samples, then used them for a second round of fine-tuning.',
        R1,
      ),
      step(
        'Learning what people prefer',
        'Two answers can both be correct, but one may be clearer or kinder. People compare pairs of answers and choose the better one. The model learns to lean toward the answers people prefer.',
        'There are several methods. RLHF first trains a second model to predict what people prefer. DPO learns from the pairs directly. R1 used fixed rules for reasoning tasks and a learned judge for general questions.',
        R1,
      ),
    ],
  },
  // ------------------------------------------------------------------ 8
  {
    id: 'reinforcement',
    glossary: ['reinforcement learning', 'reward function', 'policy', 'GRPO', 'reward hacking', 'chain of thought'],
    beats: [
      step(
        'Learning by trying',
        'The model gets a question and writes several answers. Each answer gets a score. Then the model is adjusted so that the better answers become more likely. The circle repeats many times.',
        'DeepSeek-R1 used a method called GRPO. It compares each answer with the average of its own group, so it does not need a second model to estimate the value of an answer. This happens only in training. When you use the model, there are no scores and no changes.',
        R1,
      ),
      step(
        'Who gives the score?',
        'For many tasks a simple rule is enough. Is the final number correct? Does the program pass its tests? When there is no clear right answer, a second model that has learned from human choices gives the score.',
        'DeepSeek-R1-Zero was trained only with rules: one for the correct answer and one for the format. The final R1 also used learned judges, but only for general questions that rules cannot check.',
        R1,
      ),
      step(
        'When the model cheats',
        'A model learns whatever earns points. If long answers score well, it will write long answers, even empty ones. This is called reward hacking. Choosing a fair score is one of the hardest parts of the work.',
        'The R1 authors avoided learned judges for reasoning because large-scale training tends to find their weak spots. They also list other limits of the method, such as mixing languages in one answer and being sensitive to how a question is written.',
        R1,
      ),
    ],
  },
  // ------------------------------------------------------------------ 9
  {
    id: 'distillation',
    glossary: ['distillation', 'teacher model', 'student model', 'reasoning distillation'],
    beats: [
      step(
        'A big model teaches a small one',
        'Very large models are expensive to run. So a large model, the teacher, solves many problems and writes down every step. A small model, the student, learns from these solutions and becomes much better than it could be on its own.',
        'DeepSeek used 800,000 samples written with R1 to fine-tune six open models from 1.5 to 70 billion parameters. The students are based on Qwen 2.5 and Llama 3. In the report’s comparison this worked better than running reinforcement learning on a 32B model directly.',
        R1,
      ),
      step(
        'Steps teach more than answers',
        'If the student only saw final answers, it would have to guess how they were found. Because it sees the full solution, it learns how to think through a problem. Some skill is still lost, and the smallest students lose the most.',
        'On the AIME 2024 maths exam the teacher scored 79.8%. The 32B student reached 72.6%, the 7B student 55.5% and the 1.5B student 28.9%.',
        R1,
      ),
      step(
        'Choose the size you need',
        'A small model can run on a laptop. A larger one needs a server but makes fewer mistakes. Bigger is not always better: here the 32B student scores slightly higher than the 70B one, because they started from different models.',
        'Distillation is not the same as compression, which comes two stations later. Distillation trains a new, smaller model. Compression stores the same model with less precision. The two are often combined.',
        R1,
      ),
    ],
  },
  // ------------------------------------------------------------------ 10
  {
    id: 'evaluation',
    glossary: ['benchmark', 'hallucination', 'safety evaluation', 'jailbreak', 'contamination', 'human evaluation'],
    beats: [
      step(
        'Exams for models',
        'How do you know if a model is good? You give it tests with known answers. There are tests for maths, for programming and for general knowledge. The columns show what DeepSeek-R1 scored on six of them.',
        'Scores depend on how the question is written, how the answer is picked and how it is marked. Results should only be compared when they were measured in the same way.',
        R1,
      ),
      step(
        'A good score is not the whole story',
        'A model can pass a maths exam and still invent facts with full confidence. It can also be tricked into giving harmful answers. Testers attack the model on purpose to find these problems before others do.',
        'Invented facts are called hallucinations. Tricks that get around the rules are called jailbreaks. Good safety testing also checks the opposite mistake: refusing harmless questions.',
        R1,
      ),
      step(
        'Did it see the questions before?',
        'If a test question was already in the training text, a good score only shows good memory. So the training text is compared with the tests. People also read the answers and judge what numbers miss, such as tone and usefulness.',
        'This problem is called contamination. Common remedies are searching for overlapping text, keeping some tests private and using questions written after the training data was collected.',
        R1,
      ),
    ],
  },
  // ------------------------------------------------------------------ 11
  {
    id: 'compression',
    glossary: ['quantization', 'pruning', 'FP8', 'INT4', 'GPU memory', 'offloading'],
    beats: [
      step(
        'The model is very large',
        'A model is a huge collection of numbers called weights. DeepSeek-V3 has 671 billion of them. Stored in the usual format, they take 1.3 terabytes, far more than any single GPU can hold.',
        'The usual format is BF16, with 2 bytes for each number. FP32 uses 4 bytes, FP8 uses 1 and INT4 uses about half a byte. V3 was trained with FP8 for most calculations, and its weights were released in FP8, about 671 GB.',
        V3,
      ),
      step(
        'Store each number more roughly',
        'We can round the numbers so that each one takes less space, just as 0.7312 can be written as 0.7. This is called quantization. A little rounding hardly changes the answers. Too much makes the model clearly worse.',
        'For most open models, 4 bits is the practical limit today. Another method, pruning, removes weights that hardly matter. Both have to be checked with real tasks, because small rounding errors can add up.',
        V3,
      ),
      step(
        'When it still does not fit',
        'Weights that do not fit in GPU memory can be kept in normal computer memory or on the disk. It works, but it is slow, because every new word has to wait for the weights to arrive.',
        'GPU memory delivers about 3 TB per second, normal memory 50 to 100 GB per second and a fast disk about 7 GB per second. For each new token the weights in use have to be read again, so the slowest part sets the speed.',
        V3,
      ),
    ],
  },
  // ------------------------------------------------------------------ 12
  {
    id: 'inference',
    glossary: ['inference', 'prefill', 'decode', 'KV cache', 'temperature', 'continuous batching'],
    beats: [
      step(
        'What happens when you press Enter',
        'Your question goes to a server and waits its turn for a moment. It is cut into tokens, the model reads it, and then the answer is written one token at a time and sent back to your screen.',
        'A scheduler groups the requests of many people so that the GPU is never idle. When one answer is finished, the next request takes its place at once. This is called continuous batching.',
        V3,
      ),
      step(
        'First it reads, then it writes',
        'Reading is fast, because all tokens of your question are processed together. Writing is slower, because each new word depends on the one before it. That is why an answer appears word by word.',
        'Reading is called prefill and sets the wait for the first word. Writing is called decode, and its speed depends on how fast the weights can be read from memory. V3 is served with separate groups of machines for the two jobs.',
        V3,
      ),
      step(
        'Notes, so nothing is read twice',
        'While it works, the model keeps notes about every token so far. This is the KV cache. Without it, the model would have to read the whole conversation again for each new word. Long conversations need a lot of this memory.',
        'The cache is often split into small pages, so that it can be shared and reused. V3 keeps it small with Multi-head Latent Attention. Another trick is speculative decoding, where a quick guess for several tokens is checked in one go.',
        V2,
        V3,
      ),
    ],
  },
  // ------------------------------------------------------------------ 13
  {
    id: 'deployment',
    glossary: ['load balancer', 'autoscaling', 'request queue', 'latency', 'cost per million tokens', 'local inference'],
    beats: [
      step(
        'Many people, many servers',
        'Millions of people may ask questions at the same time. A gateway checks who is asking. A load balancer sends each question to a server that has time. When more people arrive, more servers are started.',
        'V3 weights take about 671 GB in FP8, more than the 640 GB of a server with eight 80 GB GPUs. So one copy of the model needs at least two such servers. The report describes much larger groups: 32 GPUs for reading and 320 for writing.',
        V3,
      ),
      step(
        'Keeping an eye on it',
        'Screens show how long people wait, how busy the servers are and whether something is failing. The people who run the service can then react before most users notice a problem.',
        'Averages hide problems, so teams look at the slowest 5% of requests. They follow the wait for the first word, the speed of writing, the length of the queue and the error rate.',
        V3,
      ),
      step(
        'What an answer costs',
        'GPUs are rented by the hour, so an idle server costs as much as a busy one. The more questions each server answers, the cheaper every answer gets. Open “Try it” to see how the price changes.',
        'An example: 16 GPUs at 2 dollars per hour cost 32 dollars per hour. If they write 4,000 tokens per second in total, one million tokens cost about 2.20 dollars, before network, storage and profit. Real prices are set differently.',
        V3,
      ),
    ],
  },
  // ------------------------------------------------------------------ 14
  {
    id: 'improvement',
    glossary: ['feedback loop', 'knowledge cutoff', 'fine-tuning', 'canary release', 'LoRA'],
    beats: [
      step(
        'The model does not learn from your chat',
        'Once a model is released, its weights are frozen. Talking to it does not change it. It can only improve when its makers train a new version.',
        'Some apps seem to remember you. They save notes outside the model and add them to your next question. The model itself stays the same.',
        V3,
        R1,
      ),
      step(
        'Four reasons for a new version',
        'Users report bad answers. Tests show weak spots. The world changes and there is new text to read. Researchers find better methods. All of this goes into the next training run.',
        'Feedback is only used if privacy rules allow it. Failed tests become new training examples, but the test questions themselves must stay out of the training data. An app can also look up recent facts without any new training.',
        V3,
        R1,
      ),
      step(
        'Then it starts again',
        'The new version is trained, tested and first given to a small group of users. If all goes well, everyone gets it. Then the work begins again with collecting data. You have now seen the whole journey.',
        'Giving a new version to a few users first is called a canary release. Not every fix needs a full training run. Small add-ons such as LoRA can change behaviour while the original weights stay as they are.',
        V3,
        R1,
      ),
    ],
  },
]

export const getContent = (stage: number): StageContent => CONTENT[stage]
