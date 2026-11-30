package com.prepflow.user;

import java.util.List;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/users")
public class UserSocialController {
    private final UserRepository users;
    private final UserFollowRepository follows;

    public UserSocialController(UserRepository users, UserFollowRepository follows) {
        this.users = users;
        this.follows = follows;
    }

    @GetMapping("/search")
    public List<PublicUser> search(@AuthenticationPrincipal String currentUserId,
            @RequestParam(defaultValue = "") String query) {
        String normalizedQuery = query.trim();
        if (normalizedQuery.isEmpty()) return List.of();
        List<User> matches = users.findTop10ByUsernameContainingIgnoreCaseOrderByUsernameAsc(normalizedQuery);
        Set<String> followingIds = matches.isEmpty() ? Set.of() : Set.copyOf(
                follows.findFollowingIds(currentUserId, matches.stream().map(User::getId).toList()));
        return matches.stream().map(user -> new PublicUser(user.getId(), user.getUsername(),
                user.getName(), user.getCollege(), followingIds.contains(user.getId()))).toList();
    }

    @PostMapping("/{userId}/follow")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void follow(@AuthenticationPrincipal String currentUserId, @PathVariable String userId) {
        if (currentUserId.equals(userId)) throw new IllegalArgumentException("You cannot follow yourself.");
        User target = users.findById(userId).orElseThrow(() -> new IllegalArgumentException("User not found."));
        if (!follows.existsByFollower_IdAndFollowing_Id(currentUserId, userId)) {
            follows.saveAndFlush(new UserFollow(users.getReferenceById(currentUserId), target));
        }
    }

    @DeleteMapping("/{userId}/follow")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unfollow(@AuthenticationPrincipal String currentUserId, @PathVariable String userId) {
        follows.deleteByFollower_IdAndFollowing_Id(currentUserId, userId);
    }

    @GetMapping("/{userId}/follow-status")
    public FollowStatus status(@AuthenticationPrincipal String currentUserId, @PathVariable String userId) {
        return new FollowStatus(!currentUserId.equals(userId)
                && follows.existsByFollower_IdAndFollowing_Id(currentUserId, userId));
    }

    public record PublicUser(String id, String username, String name, String college, boolean following) { }
    public record FollowStatus(boolean following) { }
}
