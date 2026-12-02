package com.prepflow.aptitude;

import java.util.List;
import java.util.Locale;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.core.annotation.Order;

@Component
@Order(0)
public class AptitudeCatalogSeeder implements ApplicationRunner {
    private final AptitudeCategoryRepository categories;
    private final AptitudeCatalogTopicRepository topics;

    public AptitudeCatalogSeeder(
            AptitudeCategoryRepository categories,
            AptitudeCatalogTopicRepository topics
    ) {
        this.categories = categories;
        this.topics = topics;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (categories.count() > 0) return;

        int categoryOrder = 0;
        for (CategorySeed seed : catalog()) {
            AptitudeCategory category = new AptitudeCategory();
            category.setName(seed.name());
            category.setDescription(seed.description());
            category.setSlug(slug(seed.name()));
            category.setSortOrder(categoryOrder++);
            categories.save(category);

            int topicOrder = 0;
            for (TopicSeed topicSeed : seed.topics()) {
                AptitudeCatalogTopic topic = new AptitudeCatalogTopic();
                topic.setCategory(category);
                topic.setName(topicSeed.name());
                topic.setDescription(topicSeed.description());
                topic.setSlug(slug(topicSeed.name()));
                topic.setSortOrder(topicOrder++);
                topics.save(topic);
            }
        }
    }

    private List<CategorySeed> catalog() {
        return List.of(
                new CategorySeed("Quantitative Aptitude",
                        "Practice arithmetic, number properties and applied mathematics.",
                        List.of(
                                topic("Number System", "Work with integers, factors, multiples and divisibility."),
                                topic("Simplification", "Apply order of operations to simplify numerical expressions."),
                                topic("Percentages", "Convert between fractions, decimals and percentage changes."),
                                topic("Profit and Loss", "Calculate selling price, cost price, profit and loss."),
                                topic("Simple Interest", "Find interest and principal values using simple interest."),
                                topic("Compound Interest", "Calculate growth over time with compounding."),
                                topic("Ratio and Proportion", "Compare quantities and solve proportional relationships."),
                                topic("Averages", "Find averages and work through changes to grouped values."),
                                topic("Problems on Ages", "Translate age relationships into solvable equations."),
                                topic("Time and Work", "Compare work rates and calculate completion times."),
                                topic("Pipes and Cisterns", "Solve fill and drain problems using flow rates."),
                                topic("Time, Speed and Distance", "Relate travel time, speed and distance."),
                                topic("Problems on Trains", "Solve train questions involving length, speed and crossings."),
                                topic("Boats and Streams", "Compare boat speed with the speed of a stream."),
                                topic("Mixtures and Allegations", "Solve concentration and replacement problems."),
                                topic("Permutations and Combinations", "Count ordered and unordered arrangements."),
                                topic("Probability", "Calculate the likelihood of outcomes in defined events."),
                                topic("Mensuration", "Find measurements of common two-dimensional and solid shapes.")
                        )),
                new CategorySeed("Logical Reasoning",
                        "Build clear reasoning across patterns, relationships and deductions.",
                        List.of(
                                topic("Number Series", "Identify rules that connect terms in a number sequence."),
                                topic("Alphabet Series", "Find letter patterns and missing positions in sequences."),
                                topic("Coding and Decoding", "Apply encoding rules to letters, words and numbers."),
                                topic("Blood Relations", "Map family relationships from short descriptions."),
                                topic("Direction Sense", "Track turns, directions and relative positions."),
                                topic("Seating Arrangements", "Deduce positions from linear and circular clues."),
                                topic("Puzzles", "Combine clues to determine a set of logical outcomes."),
                                topic("Syllogisms", "Evaluate conclusions drawn from categorical statements."),
                                topic("Analogies", "Recognize relationships between pairs of ideas or objects."),
                                topic("Classification", "Identify the item that does not share a stated pattern."),
                                topic("Statement and Conclusion", "Check whether conclusions follow from given statements."),
                                topic("Data Sufficiency", "Decide whether the supplied facts answer a question.")
                        )),
                new CategorySeed("Verbal Ability",
                        "Develop vocabulary, grammar and reading comprehension skills.",
                        List.of(
                                topic("Synonyms", "Choose words with meanings close to the given word."),
                                topic("Antonyms", "Choose words with meanings opposite to the given word."),
                                topic("Sentence Correction", "Improve sentence grammar, usage and construction."),
                                topic("Error Spotting", "Locate grammatical and usage errors in sentences."),
                                topic("Fill in the Blanks", "Select words that complete a sentence in context."),
                                topic("Reading Comprehension", "Read passages and assess meaning, detail and inference."),
                                topic("Para Jumbles", "Arrange sentences into a coherent paragraph."),
                                topic("Active and Passive Voice", "Convert sentences between active and passive voice."),
                                topic("Direct and Indirect Speech", "Convert quoted speech into reported speech."),
                                topic("Vocabulary", "Build word knowledge through meaning and usage.")
                        )),
                new CategorySeed("Data Interpretation",
                        "Read visualized data and answer questions using the information shown.",
                        List.of(
                                topic("Tables", "Compare values and calculate results from tabular data."),
                                topic("Bar Graphs", "Read and compare values displayed in bar charts."),
                                topic("Pie Charts", "Interpret proportions and percentages in pie charts."),
                                topic("Line Graphs", "Track changes and compare data across a line graph."),
                                topic("Caselets", "Extract relevant figures from a short written data set."),
                                topic("Mixed Graphs", "Combine information presented in more than one chart type.")
                        ))
        );
    }

    private TopicSeed topic(String name, String description) {
        return new TopicSeed(name, description);
    }

    private String slug(String value) {
        return value.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("(^-|-$)", "");
    }

    private record CategorySeed(String name, String description, List<TopicSeed> topics) { }
    private record TopicSeed(String name, String description) { }
}
